import { Signal, signalRank } from './models';

export const CLASSIFIER_VERSION = 2 as const;
export const LIST_MAIL =
  /\b(?:unsubscribe|newsletter|opt[- ]out|view (?:this|it) in (?:your )?browser|manage (?:your )?(?:email )?preferences|email preferences|mailing list|no longer wish to receive)\b/i;
export const PROMO =
  /\b(?:sale|savings|discounts?|deals?|offers?|save up to|limited time|shop now|newsletter|unsubscribe|last chance|black friday|cyber monday|templates?|guide|tutorial|invoice software|invoice generator|receipt books?|coming soon|introducing|announcing|waitlist|tips|how to)\b|\d+(?:\.\d+)?\s*%\s*off\b|(?:save|off|discount)\s*[$£€]\s*\d|[$£€]\s*\d+(?:\.\d+)?\s*(?:off|discount)|\bfree\b(?!\s+of\s+charge)|\d+\s+(?:ways|tips|reasons|steps)\b|\bwelcome to (?:summer|winter|spring|autumn|fall)\b/i;
const SEGMENT =
  /\s+[—–]\s+|\s*[|•]\s*|\s*;\s*|\s+-\s+|\s*[!?]+\s*|\s*\.\s+|,\s+(?=plus\b|and\s+(?:get|save|shop|enjoy)\b)/i;
const COLON = /\s*:\s*/;
const BRAND = /^[A-Z][\w&'.+-]*(?:\s+[A-Z][\w&'.+-]*){0,2}$/;
const BRAND_STOP =
  /^(?:rethinking|how|why|what|when|where|who|which|a|an|the|this|that|not|no|coming|opinion|fiction|today|tomorrow|update|updates|news|notes|new|weekly|daily|monthly|breaking|alert|reminder|tips|guide|season|episode|limited|last|free)$/i;
const EVENT_HEAD =
  /^(?:tracking|order|invoice|receipt|payment|delivery|shipping|password|account|welcome)$/i;
const FUNCTION_WORD =
  /^(?:and|or|but|for|of|to|in|on|at|by|with|without|from|our|your|my|is|are|was|were|has|have|it|its|as|be|been|we|you|they|their)$/i;
export const REST_RULES = {
  ID: /^(?:for\s+|ref(?:erence)?:?\s+|no\.?\s+|number:?\s+)?(?:(?:order|invoice|receipt|payment|shipment|booking|reservation)\s+)?#?\s*(?=[a-z0-9][a-z0-9-]*\d)[a-z0-9][a-z0-9-]{1,31}$/i,
  FOR: /^for\s+your\s+(?:[\w&'.-]+\s+){0,2}(?:subscription|order|purchase|payment|plan|membership|booking|renewal|account)$/i,
  FROM: /^(?:from|at|by)\s+([A-Z][\w&'.+-]*(?:\s+[A-Z][\w&'.+-]*){0,2})$/,
  TIME: /^(?:for\s+|on\s+|by\s+)?(?:today|tonight|tomorrow|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)(?:,?\s+[a-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?)?$|^(?:for\s+|on\s+|by\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?$/i,
};
type RestRule = keyof typeof REST_RULES | 'EMPTY' | 'BRAND' | null;
type EventRow = {
  id: string;
  signal: Signal;
  pattern: RegExp;
  needsMore?: boolean;
  brand?: boolean;
};
const ID = '#?[a-z0-9-]{0,16}\\d[a-z0-9-]{0,16}';
const row = (
  id: string,
  signal: Signal,
  source: string,
  needsMore = false,
  brand = false,
): EventRow => ({
  id,
  signal,
  pattern: new RegExp(`^(?:${source})(?=$|[\\s.,:!?])`, 'i'),
  needsMore,
  brand,
});
export const EVENT_ROWS: readonly EventRow[] = [
  row(
    'S1',
    'SHIPPING',
    `(?:your\\s+(?:order|package|parcel|item|shipment|delivery|return)(?:\\s+${ID})?|(?:order|package|parcel|item|shipment|delivery|return)\\s+${ID})\\s+(?:has shipped|shipped|has been (?:shipped|dispatched|delivered|received)|was (?:dispatched|delivered)|is on (?:its|the) way|is out for delivery|has (?:been )?delivered|has arrived|is arriving|will arrive|is scheduled)`,
  ),
  row(
    'S2',
    'SHIPPING',
    "we(?:'ve|\\s+have)?\\s*(?:have\\s+)?(?:shipped|dispatched|sent)\\s+your\\s+(?:order|package|parcel|item|shipment)",
  ),
  row(
    'S3',
    'SHIPPING',
    '(?:your\\s+)?(?:tracking|shipment)\\s+(?:number|info(?:rmation)?|details|id)(?:\\s+is)?',
    true,
  ),
  row('S4', 'SHIPPING', '(?:your\\s+)?(?:shipping|delivery|dispatch)\\s+confirmation'),
  row('S5', 'SHIPPING', 'out for delivery', true),
  row(
    'T1',
    'TRANSACTION',
    `(?:your\\s+)?(?:invoice|receipt)(?:\\s+${ID})?(?:\\s+(?:is\\s+)?(?:ready|available|attached|enclosed|here|due))?`,
    true,
  ),
  row('T2', 'TRANSACTION', '(?:your\\s+)?order confirmation'),
  row('T3', 'TRANSACTION', 'payment\\s+(?:receipt|confirmation)', true),
  row('T4', 'TRANSACTION', `(?:your\\s+)?order(?:\\s+${ID})?\\s+(?:is\\s+|has been\\s+)?confirmed`),
  row('T5', 'TRANSACTION', 'than(?:ks|k you)\\s+for\\s+your\\s+(?:order|purchase|payment)'),
  row(
    'T6',
    'TRANSACTION',
    "we(?:'ve|\\s+have)?\\s*(?:have\\s+)?received\\s+your\\s+(?:payment|order)",
  ),
  row(
    'T7',
    'TRANSACTION',
    'your\\s+payment\\s+(?:was|has been|is)\\s+(?:successful|received|processed|complete(?:d)?|confirmed)',
  ),
  row('T8', 'TRANSACTION', 'your\\s+refund\\s+has\\s+been\\s+(?:processed|issued)'),
  row('T9', 'TRANSACTION', "here(?:'s|\\s+is)\\s+your\\s+(?:receipt|invoice)"),
  row(
    'T10',
    'TRANSACTION',
    "your\\s+(?:[\\w&'.-]+\\s+){0,2}(?:renewal|subscription|ticket|booking|reservation|membership)\\s+(?:receipt|confirmation)",
  ),
  row(
    'R1',
    'ACCOUNT_RECOVERY',
    '(?:your\\s+)?password reset(?:\\s+(?:request(?:ed)?|code|link|instructions?|confirmation|email))?',
  ),
  row('R2', 'ACCOUNT_RECOVERY', '(?:please\\s+)?reset your password'),
  row('R3', 'ACCOUNT_RECOVERY', '(?:please\\s+)?(?:verify|confirm) your email(?:\\s+address)?'),
  row('R4', 'ACCOUNT_RECOVERY', "here(?:'s|\\s+is)\\s+your\\s+password reset link"),
  row('R5', 'ACCOUNT_RECOVERY', '(?:your\\s+)?verification code(?:\\s+is)?', true),
  row(
    'P1',
    'POLICY_NOTICE',
    "(?:we(?:'ve|\\s+have)?\\s+updated|updates?\\s+to)\\s+(?:our|the)\\s+(?:privacy (?:policy|notice|statement)|terms(?: of (?:service|use))?|data policy)",
  ),
  row(
    'P2',
    'POLICY_NOTICE',
    '(?:our\\s+|the\\s+)?(?:privacy (?:policy|notice)|terms of (?:service|use))\\s+(?:has been updated|update)',
  ),
  row('P3', 'POLICY_NOTICE', 'changes to our terms(?: of (?:service|use))?'),
  row(
    'P4',
    'POLICY_NOTICE',
    'important changes to our (?:privacy policy|terms of (?:service|use))',
  ),
  row('G1', 'SIGNUP', 'welcome to', false, true),
  row('G2', 'SIGNUP', 'thanks for signing up(?:\\s+(?:for|to))?', false, true),
  row(
    'G3',
    'SIGNUP',
    'your\\s+(?:new\\s+)?account\\s+(?:is\\s+(?:ready|now active)|has been created)',
  ),
];
export function normalizeSubject(subject: string) {
  return subject
    .replace(/[‘’ʼ´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[\u00a0\s]+/g, ' ')
    .trim()
    .replace(/^(?:(?:re|fw|fwd)\s*:\s*|\[[^\]]{1,32}\]\s*)+/i, '')
    .trim();
}
const trimPunctuation = (value: string) =>
  value
    .trim()
    .replace(/[.!?]+$/, '')
    .trim();
function restRule(remainder: string): RestRule {
  if (!remainder) return 'EMPTY';
  return (
    (Object.keys(REST_RULES) as (keyof typeof REST_RULES)[]).find((key) =>
      REST_RULES[key].test(remainder),
    ) ?? null
  );
}
const seasonal =
  /^(?:summer|winter|spring|autumn|fall|the|our|a|an|my|this|your|all|mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:\b|$)/i;
export function admitAnchor(clause: string) {
  if (clause.length > 256) return [];
  return EVENT_ROWS.flatMap((event) => {
    const match = event.pattern.exec(clause);
    if (!match) return [];
    const remainder = trimPunctuation(clause.slice(match[0].length));
    const rest: RestRule = event.brand
      ? BRAND.test(remainder) && !seasonal.test(remainder)
        ? 'BRAND'
        : null
      : restRule(remainder);
    const qualified =
      !event.needsMore ||
      rest !== 'EMPTY' ||
      /\d|\b(?:ready|available|attached|enclosed|here|due)\b/i.test(match[0]);
    return [
      {
        signal: event.signal,
        pattern: event.id,
        remainder,
        restRule: rest,
        admitted: rest !== null && qualified,
        needsMore: !qualified,
      },
    ];
  });
}
function brandPrefix(value: string) {
  const words = value.split(' ');
  return (
    words.length <= 4 &&
    !/\d/.test(value) &&
    !BRAND_STOP.test(words[0]!) &&
    words.every((word) => !EVENT_HEAD.test(word) && /^[a-z][\w&'.+-]*$/i.test(word)) &&
    (!/[A-Z]/.test(value) || words.every((word) => /^[A-Z]/.test(word)))
  );
}
export function siblingOK(value: string) {
  const words = trimPunctuation(value).split(' ');
  if (/^(?:Team|Support|Notifications|Care|Service|Shipping|Billing)$/.test(words.at(-1) ?? ''))
    words.pop();
  return (
    words.length >= 1 &&
    words.length <= 2 &&
    words.every(
      (word) =>
        /^[A-Z][\w&'.+-]*$/.test(word) && !BRAND_STOP.test(word) && !FUNCTION_WORD.test(word),
    )
  );
}
export type SubjectTrace = {
  signal: Signal;
  rule: string;
  segment: number | null;
  part: number | null;
  pattern: string | null;
  remainder: string | null;
  restRule: RestRule;
};
const bulk = (rule: string): SubjectTrace => ({
  signal: 'BULK',
  rule,
  segment: null,
  part: null,
  pattern: null,
  remainder: null,
  restRule: null,
});
function classifySegment(text: string, segment: number): SubjectTrace {
  const parts = text.split(COLON);
  let part = 0;
  if (!admitAnchor(parts[0]!).length && parts.length > 1 && brandPrefix(parts[0]!)) part = 1;
  const anchors = admitAnchor(parts[part]!);
  const tails = parts.slice(part + 1);
  for (const anchor of anchors) {
    const trace = {
      ...bulk('remainder'),
      segment,
      part,
      pattern: anchor.pattern,
      remainder: anchor.remainder,
      restRule: anchor.restRule,
    };
    if (PROMO.test(text)) return { ...trace, rule: 'promo' };
    if (tails.some((tail) => !REST_RULES.ID.test(trimPunctuation(tail))))
      return { ...trace, rule: 'colon' };
    if (anchor.admitted || (anchor.needsMore && anchor.restRule === 'EMPTY' && tails.length > 0))
      return {
        ...trace,
        signal: anchor.signal,
        rule: 'event',
        restRule: tails.length ? 'ID' : trace.restRule,
      };
  }
  const first = anchors[0];
  return first
    ? {
        ...bulk('remainder'),
        segment,
        part,
        pattern: first.pattern,
        remainder: first.remainder,
        restRule: first.restRule,
      }
    : bulk('no-anchor');
}
// Diagnostic entry point for synthetic tests only. Callers must never render, log or save traces.
function classifyDecision(subject: string): SubjectTrace {
  const text = normalizeSubject(subject);
  if (text.length > 256) return bulk('length');
  if (/[\u3000-\u9fff\u0400-\u04ff\u0600-\u06ff]/.test(text)) return bulk('script');
  if (LIST_MAIL.test(text)) return bulk('list-mail');
  const segments = text
    .split(SEGMENT)
    .map((s) => s.trim())
    .filter(Boolean);
  const traces = segments.map(classifySegment);
  const eligible = traces.filter(
    (trace) =>
      trace.signal !== 'BULK' &&
      segments.every(
        (other, index) => traces[index]!.signal !== 'BULK' || PROMO.test(other) || siblingOK(other),
      ),
  );
  if (!eligible.length) {
    const event = traces.find((trace) => trace.signal !== 'BULK');
    return event
      ? { ...event, signal: 'BULK', rule: 'sibling' }
      : (traces.find((trace) => trace.pattern) ?? bulk('no-anchor'));
  }
  return eligible.sort(
    (a, b) => signalRank[a.signal] - signalRank[b.signal] || a.pattern!.localeCompare(b.pattern!),
  )[0]!;
}
// Not imported by application code; bundlers can remove this diagnostic export.
export function classifySubjectTraced(subject: string): SubjectTrace {
  const decision = classifyDecision(subject);
  return typeof __DEV__ !== 'undefined' && !__DEV__
    ? { ...bulk('diagnostics-disabled'), signal: decision.signal }
    : decision;
}
export function subjectSignal(subject: string): Signal {
  return classifyDecision(subject).signal;
}
