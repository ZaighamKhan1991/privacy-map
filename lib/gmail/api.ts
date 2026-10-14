import { z } from 'zod';
import { isExcludedSender, registrableDomain } from '../data/senders';
import { classifySubject, senderDomain } from '../import/mbox';
import {
  ImportCandidate,
  ImportResult,
  ImportResultSchema,
  signalRank,
  canonicalSignals,
} from '../import/models';

export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.metadata';
export const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
export const GmailReadOptionsSchema = z
  .object({
    mailbox: z.enum(['INBOX', 'ALL_MAIL']),
    limit: z.union([z.literal(100), z.literal(500), z.literal(1000)]),
  })
  .strict();
export type GmailReadOptions = z.infer<typeof GmailReadOptionsSchema>;
export class GmailError extends Error {
  constructor(
    public code: 'AUTH' | 'NETWORK' | 'RESPONSE' | 'LIMIT',
    message: string,
  ) {
    super(message);
  }
}
const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,256}$/);
const pageSchema = z
  .object({
    messages: z
      .array(z.object({ id: idSchema }).strict())
      .max(100)
      .optional(),
    nextPageToken: z.string().min(1).max(4096).optional(),
  })
  .strict();
const messageSchema = z
  .object({
    id: idSchema,
    payload: z
      .object({
        headers: z
          .array(
            z
              .object({
                name: z.string().max(100),
                value: z.string().max(16384),
              })
              .strict(),
          )
          .max(10)
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

async function getJson(url: URL, token: string, signal: AbortSignal) {
  // Never put credentials in URLs, cache, cookies, redirects, or error messages.
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(20000)]);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: requestSignal,
    });
  } catch {
    signal.throwIfAborted();
    throw new GmailError(
      'NETWORK',
      'Google could not be reached or the request timed out. No partial suggestions were added. Try again.',
    );
  }
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 401)
      throw new GmailError(
        'AUTH',
        'Gmail access expired or was revoked. Choose your account again.',
      );
    throw new GmailError(
      'NETWORK',
      response.status === 403
        ? 'Google denied Gmail access. Check the granted permission, Gmail API setup, and account restrictions. No partial suggestions were added.'
        : response.status === 429
          ? 'Google limited requests. Wait and try again; no partial suggestions were added.'
          : 'Google could not complete this read. No partial suggestions were added. Try again.',
    );
  }
  if (!response.body) throw new GmailError('RESPONSE', 'Google returned an unsupported response.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '',
    bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      signal.throwIfAborted();
      if (chunk.done) break;
      bytes += chunk.value.length;
      if (bytes > 128 * 1024)
        throw new GmailError(
          'RESPONSE',
          'Google returned more metadata than this read supports. No partial suggestions were added.',
        );
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text) as unknown;
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof GmailError) throw error;
    throw new GmailError(
      'RESPONSE',
      'Google returned an unreadable response. No partial suggestions were added.',
    );
  } finally {
    text = '';
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function readGmail(
  token: string,
  options: GmailReadOptions,
  signal: AbortSignal,
  onProgress: (read: number) => void = () => {},
): Promise<ImportResult> {
  const settings = GmailReadOptionsSchema.parse(options);
  const importedAt = new Date().toISOString().slice(0, 10);
  const origin = { kind: 'GMAIL' as const, ...settings };
  const candidates = new Map<string, ImportCandidate>();
  const seenIds = new Set<string>(),
    pageTokens = new Set<string>();
  const controller = new AbortController();
  const readSignal = AbortSignal.any([signal, controller.signal]);
  let messages = 0,
    excluded = 0,
    malformed = 0,
    pageToken: string | undefined;
  let limited = false;
  try {
    // A changing mailbox or repeated page token must never cause an unbounded read.
    for (let page = 0; page < 20; page++) {
      readSignal.throwIfAborted();
      const url = new URL(GMAIL_API);
      url.searchParams.set('maxResults', String(Math.min(100, settings.limit - seenIds.size)));
      url.searchParams.set('includeSpamTrash', 'false');
      url.searchParams.set('fields', 'messages(id),nextPageToken');
      if (settings.mailbox === 'INBOX') url.searchParams.set('labelIds', 'INBOX');
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const parsed = pageSchema.safeParse(await getJson(url, token, readSignal));
      if (!parsed.success)
        throw new GmailError(
          'RESPONSE',
          'Google returned unsupported message metadata. No partial suggestions were added.',
        );
      const ids = (parsed.data.messages ?? [])
        .map((m) => m.id)
        .filter((id) => {
          if (seenIds.has(id) || seenIds.size >= settings.limit) return false;
          seenIds.add(id);
          return true;
        });
      // Four requests at a time, with a bounded response and no message bodies/snippets requested.
      for (let offset = 0; offset < ids.length; offset += 4) {
        await Promise.all(
          ids.slice(offset, offset + 4).map(async (id) => {
            const detail = new URL(`${GMAIL_API}/${encodeURIComponent(id)}`);
            detail.searchParams.set('format', 'metadata');
            detail.searchParams.append('metadataHeaders', 'From');
            detail.searchParams.append('metadataHeaders', 'Subject');
            detail.searchParams.set('fields', 'id,payload(headers(name,value))');
            const parsedMessage = messageSchema.safeParse(await getJson(detail, token, readSignal));
            readSignal.throwIfAborted();
            if (!parsedMessage.success || parsedMessage.data.id !== id)
              throw new GmailError(
                'RESPONSE',
                'Google returned unsupported message metadata. No partial suggestions were added.',
              );
            const headers = parsedMessage.data.payload?.headers ?? [];
            const from = headers.filter((h) => h.name.toLowerCase() === 'from');
            const subject = headers.filter((h) => h.name.toLowerCase() === 'subject');
            const domain = from.length === 1 ? senderDomain(from[0]!.value) : null;
            const base = domain ? registrableDomain(domain) : null;
            messages++;
            if (
              !base ||
              !domain ||
              subject.length > 1 ||
              headers.some((h) => !['from', 'subject'].includes(h.name.toLowerCase()))
            )
              malformed++;
            else if (isExcludedSender(domain) || isExcludedSender(base)) excluded++;
            else {
              const signal = classifySubject(subject[0]?.value ?? '');
              const previous = candidates.get(base);
              candidates.set(base, {
                domain: base,
                classifierVersion: 2,
                signal:
                  previous && signalRank[previous.signal] <= signalRank[signal]
                    ? previous.signal
                    : signal,
                signals: canonicalSignals([...(previous?.signals ?? []), signal]),
                messageCount: (previous?.messageCount ?? 0) + 1,
                importedAt,
                origin,
              });
            }
            onProgress(messages);
          }),
        );
      }
      pageToken = parsed.data.nextPageToken;
      if (!pageToken) break;
      if (seenIds.size >= settings.limit) {
        limited = true;
        break;
      }
      if (pageTokens.has(pageToken))
        throw new GmailError(
          'LIMIT',
          'Gmail pagination changed or repeated. No partial suggestions were added; try a smaller read.',
        );
      if (page === 19) {
        limited = true;
        break;
      }
      pageTokens.add(pageToken);
    }
    readSignal.throwIfAborted();
    return ImportResultSchema.parse({
      candidates: [...candidates.values()].sort(
        (a, b) => signalRank[a.signal] - signalRank[b.signal] || a.domain.localeCompare(b.domain),
      ),
      summary: {
        importedAt,
        messages,
        excluded,
        malformed,
        candidates: candidates.size,
        bytes: 0,
        origin,
        limited,
      },
    });
  } finally {
    controller.abort();
    candidates.clear();
    seenIds.clear();
    pageTokens.clear();
    token = '';
  }
}
