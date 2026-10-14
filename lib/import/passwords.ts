import { isExcludedSender, registrableDomain } from '../data/senders';
import {
  DomainSchema,
  ImportCandidate,
  ImportResultSchema,
  MAX_DOMAINS,
  PasswordOriginSchema,
} from './models';

export class PasswordImportError extends Error {}
const invalid = () =>
  new PasswordImportError(
    'The CSV format is unsupported or malformed. No partial suggestions were added.',
  );

// Scan separators as bytes. Only header names and the chosen URL field are decoded.
// Credentials/notes are never accumulated into strings, row objects, or result state.
export async function parsePasswordCsv(
  stream: ReadableStream<Uint8Array>,
  options: {
    importedAt: string;
    signal?: AbortSignal;
    onProgress?: (bytes: number) => void;
  },
) {
  const reader = stream.getReader();
  const candidates = new Map<string, ImportCandidate>();
  let headers: string[] = [],
    field: number[] = [],
    column = 0,
    target = -1;
  let quoted = false,
    closedQuote = false,
    started = false,
    rowStarted = false,
    skipLF = false;
  let header = true,
    bytes = 0,
    rowBytes = 0,
    rows = 0,
    malformed = 0,
    excluded = 0;
  let domain: string | null = null;
  let bom = false;
  let origin: ReturnType<typeof PasswordOriginSchema.parse> | undefined;
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  options.signal?.addEventListener('abort', cancel, { once: true });
  const finishField = () => {
    if (header)
      headers.push(
        new TextDecoder('utf-8', { fatal: true })
          .decode(new Uint8Array(field))
          .trim()
          .toLowerCase(),
      );
    else if (column === target) {
      const value = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(field)).trim();
      try {
        const url = new URL(value);
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
          domain = null;
        else {
          const host = url.hostname.toLowerCase();
          const base = registrableDomain(host);
          if (isExcludedSender(host) || (base && isExcludedSender(base))) domain = 'excluded';
          else domain = base && DomainSchema.safeParse(base).success ? base : null;
        }
      } catch {
        domain = null;
      }
    }
    field = [];
    column++;
    started = false;
    closedQuote = false;
    if (column > 128) throw invalid();
  };
  const finishRow = () => {
    if (!rowStarted && !column && !started) {
      rowBytes = 0;
      return;
    }
    finishField();
    if (header) {
      const matches = headers.flatMap((h, i) =>
        ['url', 'website', 'login_uri'].includes(h) ? [i] : [],
      );
      if (matches.length !== 1)
        throw new PasswordImportError(
          'Choose a password CSV with exactly one recognized URL column: url, website, or login_uri. Columns are never guessed by position.',
        );
      target = matches[0]!;
      origin = PasswordOriginSchema.parse({ kind: 'PASSWORD_MANAGER', urlColumn: headers[target] });
      header = false;
    } else {
      if (column !== headers.length) throw invalid();
      rows++;
      if (rows > 100000)
        throw new PasswordImportError(
          'This CSV exceeds the 100,000-row limit. No partial suggestions were added.',
        );
      if (domain === 'excluded') excluded++;
      else if (!domain) malformed++;
      else {
        const previous = candidates.get(domain);
        if (!previous && candidates.size >= MAX_DOMAINS)
          throw new PasswordImportError(
            'This CSV exceeds the 2,000-domain limit. No partial suggestions were added.',
          );
        candidates.set(domain, {
          domain,
          classifierVersion: 2,
          signal: 'CREDENTIAL_SAVED',
          signals: ['CREDENTIAL_SAVED'],
          messageCount: (previous?.messageCount ?? 0) + 1,
          importedAt: options.importedAt,
          origin,
        });
      }
    }
    column = 0;
    domain = null;
    rowStarted = false;
    rowBytes = 0;
  };
  try {
    options.signal?.throwIfAborted();
    while (true) {
      const chunk = await reader.read();
      options.signal?.throwIfAborted();
      if (chunk.done) break;
      for (const byte of chunk.value) {
        bytes++;
        rowBytes++;
        if (bytes === 1 && byte === 239) {
          bom = true;
          continue;
        }
        if (bom && bytes <= 3) {
          if (byte !== (bytes === 2 ? 187 : 191)) throw invalid();
          continue;
        }
        if (bytes > 64 * 1024 * 1024 || rowBytes > 1024 * 1024)
          throw new PasswordImportError(
            'This CSV exceeds the supported file or row size. No partial suggestions were added.',
          );
        if (bytes % 32768 === 0) {
          options.onProgress?.(bytes);
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          options.signal?.throwIfAborted();
        }
        if (skipLF) {
          skipLF = false;
          if (byte === 10) continue;
        }
        if (quoted) {
          if (byte === 34) {
            quoted = false;
            closedQuote = true;
          } else if (header || column === target) field.push(byte);
        } else if (closedQuote && byte === 34) {
          quoted = true;
          closedQuote = false;
          if (header || column === target) field.push(byte);
        } else if (byte === 44) {
          finishField();
          rowStarted = true;
        } else if (byte === 10 || byte === 13) {
          finishRow();
          skipLF = byte === 13;
        } else if (closedQuote) throw invalid();
        else if (byte === 34) {
          if (started) throw invalid();
          quoted = true;
          started = true;
          rowStarted = true;
        } else {
          started = true;
          rowStarted = true;
          if (header || column === target) field.push(byte);
        }
        if (field.length > (header ? 256 : 8192)) throw invalid();
      }
    }
    if (quoted) throw invalid();
    finishRow();
    if (header || !origin)
      throw new PasswordImportError('This CSV is empty or has no recognized URL header.');
    options.signal?.throwIfAborted();
    return ImportResultSchema.parse({
      candidates: [...candidates.values()].sort((a, b) => a.domain.localeCompare(b.domain)),
      summary: {
        importedAt: options.importedAt,
        messages: rows,
        excluded,
        malformed,
        candidates: candidates.size,
        bytes,
        origin,
      },
    });
  } catch (error) {
    options.signal?.throwIfAborted();
    if (error instanceof PasswordImportError) throw error;
    throw invalid();
  } finally {
    options.signal?.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    field = [];
    headers = [];
    domain = null;
    candidates.clear();
  }
}
