import { CLASSIFIER_VERSION, subjectSignal } from './subject-signal';
import { isDomain, isExcludedSender, registrableDomain } from '../data/senders';
import {
  ImportCandidate,
  ImportResult,
  ImportResultSchema,
  MAX_DOMAINS,
  Signal,
  signalRank,
  canonicalSignals,
  MonthRanges,
} from './models';

const MAX_LINE = 16 * 1024;
const MAX_HEADERS = 64 * 1024;
export const ENVELOPE =
  /^From \S+ (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2} \d{2}:\d{2}(?::\d{2})?(?: [\w+-]+)? (\d{4})(?: .*)?$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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
  return subjectSignal(decodeSubject(subject));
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
  const monthRanges: MonthRanges = {};
  let envelopeMonth = '';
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
        const range = monthRanges[base];
        monthRanges[base] = {
          firstMonth: range && range.firstMonth < envelopeMonth ? range.firstMonth : envelopeMonth,
          lastMonth: range && range.lastMonth > envelopeMonth ? range.lastMonth : envelopeMonth,
        };
        candidates.set(base, {
          domain: base,
          classifierVersion: CLASSIFIER_VERSION,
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
    const envelope = !truncated && ENVELOPE.exec(text);
    if (envelope) {
      finishMessage();
      envelopeMonth = `${envelope[2]}-${String(MONTHS.indexOf(envelope[1]!) + 1).padStart(2, '0')}`;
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
      monthRanges,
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
    envelopeMonth = '';
    for (const domain of Object.keys(monthRanges)) delete monthRanges[domain];
  }
}
