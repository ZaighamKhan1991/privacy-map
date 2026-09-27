import { isDomain, isExcludedSender, registrableDomain } from '../data/senders';
import {
  ImportCandidate,
  ImportResult,
  ImportResultSchema,
  MAX_DOMAINS,
  Signal,
  signalRank,
  canonicalSignals,
} from './models';

const MAX_LINE = 16 * 1024;
const MAX_HEADERS = 64 * 1024;
export const ENVELOPE =
  /^From \S+ (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2} \d{2}:\d{2}(?::\d{2})?(?: [\w+-]+)? \d{4}(?: .*)?$/;
// Prefer a weak mail trace to a false holding. Bare product/topic words are not events.
const triggers: [Signal, RegExp][] = [
  [
    'ACCOUNT_RECOVERY',
    /\b(?:reset your password|password reset|verify your email|confirm your email)\b/i,
  ],
  [
    'POLICY_NOTICE',
    /(?:^|:\s*)(?:(?:updates? to (?:our|the)|we have updated our) (?:privacy policy|terms of (?:service|use))|(?:our )?(?:privacy policy|terms of (?:service|use)) (?:update|has been updated)|changes to our terms(?: of (?:service|use))?)[.!]?$/i,
  ],
  [
    'SHIPPING',
    /\b(?:your (?:order|package|parcel) (?:has shipped|shipped|is (?:on its way|out for delivery))|your delivery(?: is (?:scheduled|arriving|out for delivery)|$)|your tracking number\s*[:#]|tracking number:\s*[a-z0-9])/i,
  ],
  [
    'TRANSACTION',
    /\b(?:your (?:receipt|invoice)\b|(?:receipt|invoice) (?:for|from)\b|payment receipt\b|invoice (?:#[a-z0-9]|attached\b)|order confirmation\b|your order (?:#[a-z0-9]|(?:is |has been )?confirmed\b))/i,
  ],
  [
    'SIGNUP',
    /\b(?:thanks for signing up|your new account(?: is ready| has been created)|welcome to [a-z][\w-]+[.!]?$)/i,
  ],
];
const marketing =
  /\b(?:sale|savings|discounts?|deals?|offers?|save up to|limited time|shop now|newsletter|unsubscribe|last chance|black friday|cyber monday|templates?|guide|tutorial|invoice software|invoice generator|receipt books?)\b|\d+(?:\.\d+)?\s*%\s*off\b|(?:save|off|discount)\s*[$£€]\s*\d|[$£€]\s*\d+(?:\.\d+)?\s*(?:off|discount)|\bfree\s+(?:invoice|receipt|delivery|shipping|book|tote|gift|template)|\bwelcome to (?:summer|winter|spring|autumn|fall)\b/i;
// A separate promotional suffix cannot erase an already stated, concrete order/payment event.
// It must follow a delimiter; marketing in the event clause still wins. Signup/policy ambiguity
// never receives this exception.
const completedEvent =
  /(?:^|:\s*)(?:your (?:order|package|parcel) (?:has shipped|shipped|is (?:on its way|out for delivery))|your (?:receipt|invoice)\b|payment receipt\b|receipt for order\b|order confirmation\b)/i;
// Decode only RFC 2047 header words. Decoded subjects never leave this function's caller.
function decodeSubject(subject: string) {
  return subject
    .replace(/\?=\s+(?==\?)/g, '?=')
    .replace(
      /=\?([^?]+)\?([bq])\?([^?]*)\?=/gi,
      (original, charset: string, encoding: string, value: string) => {
        try {
          const bytes =
            encoding.toLowerCase() === 'b'
              ? Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
              : Uint8Array.from(
                  value
                    .replace(/_/g, ' ')
                    .replace(/=([\da-f]{2})/gi, (_, hex: string) =>
                      String.fromCharCode(parseInt(hex, 16)),
                    ),
                  (c) => c.charCodeAt(0),
                );
          return new TextDecoder(charset).decode(bytes);
        } catch {
          return original;
        }
      },
    );
}
export function classifySubject(subject: string): Signal {
  const text = decodeSubject(subject).replace(/\s+/g, ' ').trim();
  const match = triggers.find(([, pattern]) => pattern.test(text));
  if (!match) return 'BULK';
  if (!marketing.test(text)) return match[0];
  const firstClause = text.split(/\s+[—–|]\s+|\s+-\s+|;\s*|,?\s+(?=plus\b)/i)[0]!;
  if (
    ['SHIPPING', 'TRANSACTION'].includes(match[0]) &&
    firstClause !== text &&
    !marketing.test(firstClause) &&
    completedEvent.test(firstClause) &&
    match[1].test(firstClause)
  )
    return match[0];
  return 'BULK';
}
export function senderDomain(from: string): string | null {
  // Conservative single-mailbox parsing. Ambiguous or exotic address syntax stays unclassified.
  const withoutComments = from.replace(/\([^()]*\)/g, '').trim();
  const angle = withoutComments.match(/^(?:[^<>]*)<([^<>]+)>\s*$/);
  const address = angle ? angle[1]!.trim() : withoutComments;
  if ((address.match(/@/g) ?? []).length !== 1) return null;
  // An unquoted comma before angle brackets can hide a second mailbox.
  if (
    angle &&
    withoutComments
      .slice(0, withoutComments.indexOf('<'))
      .replace(/"(?:[^"\\]|\\.)*"/g, '')
      .includes(',')
  )
    return null;
  const match = address.match(
    /^[a-z\d!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z\d!#$%&'*+\-/=?^_`{|}~]+)*@([a-z\d.-]+)$/i,
  );
  const domain = match?.[1]?.toLowerCase().replace(/\.$/, '');
  return domain && isDomain(domain) ? domain : null;
}
export type ParseOptions = {
  importedAt: string;
  signal?: AbortSignal;
  onProgress?: (bytes: number) => void;
};
export async function parseMbox(
  stream: ReadableStream<Uint8Array>,
  options: ParseOptions,
): Promise<ImportResult> {
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8');
  const candidates = new Map<string, ImportCandidate>();
  let bytes = 0,
    messages = 0,
    excluded = 0,
    malformed = 0;
  let line = '',
    tooLong = false,
    active = false,
    headers = false,
    headerSize = 0;
  let field = '',
    value = '',
    from = '',
    subject = '',
    fromCount = 0,
    subjectCount = 0,
    invalid = false;
  let lastYield = Date.now();
  function finishField() {
    if (field === 'from') {
      from = value;
      fromCount++;
    }
    if (field === 'subject') {
      subject = value;
      subjectCount++;
    }
    field = '';
    value = '';
  }
  function finishMessage() {
    if (!active) return;
    if (headers) {
      malformed++;
      active = false;
      return;
    }
    const domain = senderDomain(from);
    if (invalid || fromCount !== 1 || subjectCount > 1 || !domain) malformed++;
    else if (isExcludedSender(domain)) excluded++;
    else {
      const base = registrableDomain(domain);
      if (!base) malformed++;
      else if (isExcludedSender(base)) excluded++;
      else {
        const signal = classifySubject(subject);
        const previous = candidates.get(base);
        if (!previous && candidates.size >= MAX_DOMAINS)
          throw new Error(
            `This file contains more than ${MAX_DOMAINS} sender domains. Export a smaller mail selection; no partial results were added.`,
          );
        candidates.set(base, {
          domain: base,
          signal:
            previous && signalRank[previous.signal] <= signalRank[signal]
              ? previous.signal
              : signal,
          signals: canonicalSignals([...(previous?.signals ?? []), signal]),
          messageCount: (previous?.messageCount ?? 0) + 1,
          importedAt: options.importedAt,
        });
      }
    }
    // Clear transient header content at each boundary; bodies are never interpreted.
    active = false;
    from = '';
    subject = '';
  }
  function consumeLine(text: string, truncated: boolean) {
    if (!truncated && ENVELOPE.test(text)) {
      finishMessage();
      messages++;
      active = true;
      headers = true;
      invalid = false;
      headerSize = 0;
      from = '';
      subject = '';
      fromCount = 0;
      subjectCount = 0;
      field = '';
      value = '';
      return;
    }
    if (!active || !headers) return;
    headerSize += text.length;
    if (truncated || headerSize > MAX_HEADERS) {
      invalid = true;
      field = '';
      value = '';
    }
    if (text === '') {
      finishField();
      headers = false;
      return;
    }
    if (invalid) return;
    if (/^[ \t]/.test(text)) {
      if (field) value += ` ${text.trim()}`;
      return;
    }
    finishField();
    const match = text.match(/^([!-9;-~]+):[ \t]*(.*)$/);
    if (!match) return;
    const name = match[1]!.toLowerCase();
    if (name === 'from' || name === 'subject') {
      field = name;
      value = match[2]!;
    }
  }
  function consume(text: string) {
    let start = 0;
    while (start < text.length) {
      const end = text.indexOf('\n', start);
      const stop = end < 0 ? text.length : end;
      const room = MAX_LINE - line.length;
      if (stop - start > room) tooLong = true;
      if (room > 0) line += text.slice(start, Math.min(stop, start + room));
      if (end < 0) break;
      consumeLine(line.replace(/\r$/, ''), tooLong);
      line = '';
      tooLong = false;
      start = end + 1;
    }
  }
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  options.signal?.addEventListener('abort', abort);
  try {
    options.signal?.throwIfAborted();
    while (true) {
      const result = await reader.read();
      options.signal?.throwIfAborted();
      if (result.done) break;
      // Bound CPU work even when the stream supplies an unusually large chunk.
      for (let offset = 0; offset < result.value.length; offset += 64 * 1024) {
        const chunk = result.value.subarray(offset, offset + 64 * 1024);
        bytes += chunk.length;
        consume(decoder.decode(chunk, { stream: true }));
        if (Date.now() - lastYield >= 16) {
          options.onProgress?.(bytes);
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          options.signal?.throwIfAborted();
          lastYield = Date.now();
        }
      }
    }
    consume(decoder.decode());
    if (line) consumeLine(line.replace(/\r$/, ''), tooLong);
    finishMessage();
    if (!messages)
      throw new Error(
        'No supported MBOX messages were found. Choose a mail file with MBOX envelope lines, such as a Thunderbird folder file or the mbox file inside an Apple Mail export. Single .eml messages and folders are not supported.',
      );
    options.onProgress?.(bytes);
    return ImportResultSchema.parse({
      candidates: [...candidates.values()].sort(
        (a, b) => signalRank[a.signal] - signalRank[b.signal] || a.domain.localeCompare(b.domain),
      ),
      summary: {
        importedAt: options.importedAt,
        messages,
        excluded,
        malformed,
        candidates: candidates.size,
        bytes,
      },
    });
  } finally {
    options.signal?.removeEventListener('abort', abort);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    line = '';
    value = '';
    from = '';
    subject = '';
    candidates.clear();
  }
}
