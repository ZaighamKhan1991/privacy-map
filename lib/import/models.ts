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
  'ACCOUNT_RECOVERY',
  'POLICY_NOTICE',
  'SHIPPING',
  'TRANSACTION',
  'SIGNUP',
  'BULK',
]);
export type Signal = z.infer<typeof SignalSchema>;
export const signalLabels: Record<Signal, string> = {
  ACCOUNT_RECOVERY: 'Password reset or email verification',
  POLICY_NOTICE: 'Privacy policy or terms notice',
  SHIPPING: 'Shipping or delivery',
  TRANSACTION: 'Receipt, invoice, or order',
  SIGNUP: 'Welcome or signup',
  BULK: 'Other email',
};
export const signalRank: Record<Signal, number> = {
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
export const CandidateSchema = z
  .object({
    domain: DomainSchema,
    signal: SignalSchema,
    signals: z.array(SignalSchema).min(1).max(6).optional(),
    messageCount: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    importedAt: z.iso.date(),
    origin: GmailOriginSchema.optional(),
  })
  .strict()
  .refine(
    (c) =>
      !c.signals ||
      (c.signal === c.signals[0] &&
        JSON.stringify(c.signals) === JSON.stringify(canonicalSignals(c.signals))),
    'Signals must be unique, ordered, and agree with the strongest signal.',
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
    origin: GmailOriginSchema.optional(),
    limited: z.boolean().optional(),
  })
  .strict();
export type ImportSummary = z.infer<typeof SummarySchema>;
export const ImportResultSchema = z
  .object({
    candidates: z.array(CandidateSchema).max(MAX_DOMAINS),
    summary: SummarySchema,
  })
  .strict()
  .refine(
    (result) =>
      new Set(result.candidates.map((c) => c.domain)).size === result.candidates.length &&
      result.summary.candidates === result.candidates.length &&
      result.candidates.every(
        (c) => JSON.stringify(c.origin) === JSON.stringify(result.summary.origin),
      ) &&
      (result.summary.origin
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
