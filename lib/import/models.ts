import { z } from 'zod';
import { CategorySchema } from '../domain/models';
import { discoveredId, isDomain, isExcludedSender, registrableDomain } from '../data/senders';

export const MAX_DOMAINS = 2000;
export const DomainSchema = z
  .string()
  .max(253)
  .refine(
    (domain) =>
      isDomain(domain) && registrableDomain(domain) === domain && !isExcludedSender(domain),
    'Unsupported sender domain.',
  );
export const SignalSchema = z.enum([
  'CREDENTIAL_SAVED',
  'ACCOUNT_RECOVERY',
  'POLICY_NOTICE',
  'SHIPPING',
  'TRANSACTION',
  'SIGNUP',
  'BULK',
]);
export type Signal = z.infer<typeof SignalSchema>;
export const signalLabels: Record<Signal, string> = {
  CREDENTIAL_SAVED: 'Saved login in your file',
  ACCOUNT_RECOVERY: 'Password reset or email verification',
  POLICY_NOTICE: 'Privacy policy or terms notice',
  SHIPPING: 'Shipping or delivery',
  TRANSACTION: 'Receipt, invoice, or order',
  SIGNUP: 'Welcome or signup',
  BULK: 'Other email',
};
export const signalRank: Record<Signal, number> = {
  CREDENTIAL_SAVED: -1,
  ACCOUNT_RECOVERY: 0,
  POLICY_NOTICE: 1,
  SHIPPING: 2,
  TRANSACTION: 3,
  SIGNUP: 4,
  BULK: 5,
};
export function canonicalSignals(signals: Signal[]): Signal[] {
  return [...new Set(signals)].sort((a, b) => signalRank[a] - signalRank[b]);
}
export function signalStrength(signal: Signal) {
  return signal === 'BULK' ? 'Weak' : signal === 'SIGNUP' ? 'Medium' : 'Strong';
}
// Absent origin denotes the original local MBOX format; v2 saved records stay compatible.
export const GmailOriginSchema = z
  .object({
    kind: z.literal('GMAIL'),
    mailbox: z.enum(['INBOX', 'ALL_MAIL']),
    limit: z.union([z.literal(100), z.literal(500), z.literal(1000)]),
  })
  .strict();
export const PasswordOriginSchema = z
  .object({
    kind: z.literal('PASSWORD_MANAGER'),
    urlColumn: z.enum(['url', 'website', 'login_uri']),
  })
  .strict();
export const ImportOriginSchema = z.union([GmailOriginSchema, PasswordOriginSchema]);
export const CandidateSchema = z
  .object({
    domain: DomainSchema,
    signal: SignalSchema,
    classifierVersion: z.union([z.literal(1), z.literal(2)]).default(1),
    signals: z.array(SignalSchema).min(1).max(7).optional(),
    messageCount: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    importedAt: z.iso.date(),
    origin: ImportOriginSchema.optional(),
  })
  .strict()
  .refine(
    (c) =>
      !c.signals ||
      (c.signal === c.signals[0] &&
        JSON.stringify(c.signals) === JSON.stringify(canonicalSignals(c.signals))),
    'Signals must be unique, ordered, and agree with the strongest signal.',
  )
  .refine(
    (c) =>
      c.origin?.kind === 'PASSWORD_MANAGER'
        ? c.signal === 'CREDENTIAL_SAVED' &&
          (!c.signals || (c.signals.length === 1 && c.signals[0] === 'CREDENTIAL_SAVED'))
        : c.signal !== 'CREDENTIAL_SAVED' && !c.signals?.includes('CREDENTIAL_SAVED'),
    'Source and signal do not match.',
  )
  .transform((c) => ({ ...c, signals: c.signals ?? [c.signal] }));
export type ImportCandidate = z.infer<typeof CandidateSchema>;
export const SummarySchema = z
  .object({
    importedAt: z.iso.date(),
    messages: z.number().int().nonnegative(),
    excluded: z.number().int().nonnegative(),
    malformed: z.number().int().nonnegative(),
    candidates: z.number().int().nonnegative().max(MAX_DOMAINS),
    bytes: z.number().int().nonnegative(),
    origin: ImportOriginSchema.optional(),
    limited: z.boolean().optional(),
  })
  .strict();
export type ImportSummary = z.infer<typeof SummarySchema>;
// File-review metadata only. Deliberately outside CandidateSchema and every saved schema.
const MonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const MonthRangeSchema = z
  .object({ firstMonth: MonthSchema, lastMonth: MonthSchema })
  .strict()
  .refine((r) => r.firstMonth <= r.lastMonth);
export const MonthRangesSchema = z.record(DomainSchema, MonthRangeSchema);
export type MonthRanges = z.infer<typeof MonthRangesSchema>;
export const ImportResultSchema = z
  .object({
    candidates: z.array(CandidateSchema).max(MAX_DOMAINS),
    summary: SummarySchema,
    monthRanges: MonthRangesSchema.optional(),
  })
  .strict()
  .refine(
    (result) =>
      (!result.monthRanges ||
        (!result.summary.origin &&
          Object.keys(result.monthRanges).every((domain) =>
            result.candidates.some((c) => c.domain === domain),
          ))) &&
      new Set(result.candidates.map((c) => c.domain)).size === result.candidates.length &&
      result.summary.candidates === result.candidates.length &&
      result.candidates.every(
        (c) => JSON.stringify(c.origin) === JSON.stringify(result.summary.origin),
      ) &&
      (result.summary.origin?.kind === 'GMAIL'
        ? result.summary.bytes === 0 &&
          result.summary.messages <= result.summary.origin.limit &&
          typeof result.summary.limited === 'boolean'
        : result.summary.limited === undefined),
  );
export type ImportResult = z.infer<typeof ImportResultSchema>;
export const DiscoveredCompanySchema = z
  .object({
    id: z.string(),
    name: DomainSchema,
    parent: z.literal('Not reviewed'),
    category: z.enum([...CategorySchema.options, 'Unknown']),
    domain: DomainSchema,
    isDemo: z.literal(false),
    reviewed: z.literal(false),
  })
  .strict()
  .refine(
    (company) => company.id === discoveredId(company.domain) && company.name === company.domain,
  );
export type DiscoveredCompany = z.infer<typeof DiscoveredCompanySchema>;
export const ImportWorkspaceSchema = z
  .object({
    discovered: z.array(DiscoveredCompanySchema).max(MAX_DOMAINS),
    confirmed: z.record(z.string(), CandidateSchema),
    importedOnlyIds: z.array(z.string()).max(MAX_DOMAINS),
    pending: z.array(CandidateSchema).max(MAX_DOMAINS),
    rejectedDomains: z.array(DomainSchema).max(MAX_DOMAINS),
    newSourceRejectedDomains: z.array(DomainSchema).max(MAX_DOMAINS).optional(),
    summary: SummarySchema.nullable(),
  })
  .strict();
export type ImportWorkspace = z.infer<typeof ImportWorkspaceSchema>;
export const emptyImport = (): ImportWorkspace => ({
  discovered: [],
  confirmed: {},
  importedOnlyIds: [],
  pending: [],
  rejectedDomains: [],
  summary: null,
});
