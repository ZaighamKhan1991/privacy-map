// Frozen 2026-09-20 classifier, for before/after measurements only. Never imported by the app.
import type { Signal } from '../../lib/import/models';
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
