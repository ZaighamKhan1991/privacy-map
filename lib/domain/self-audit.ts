import { z } from 'zod';
import { EvidenceSchema } from './models';

export const AuditKindSchema = z.enum(['AD_PROFILE', 'OFF_PLATFORM_ACTIVITY', 'OAUTH_GRANTS']);
export type AuditKind = z.infer<typeof AuditKindSchema>;
const answers = z.enum([
  'YES',
  'NO',
  'ZERO',
  'ONE_TO_FIVE',
  'SIX_TO_TWENTY',
  'OVER_TWENTY',
  'COULD_NOT_FIND',
]);
export type AuditAnswer = z.infer<typeof answers>;
export const auditAnswerLabels: Record<AuditAnswer, string> = {
  YES: 'Yes',
  NO: 'No',
  ZERO: '0',
  ONE_TO_FIVE: '1–5',
  SIX_TO_TWENTY: '6–20',
  OVER_TWENTY: '21 or more',
  COULD_NOT_FIND: 'Couldn’t find it',
};
export const AuditReportSchema = z
  .object({
    kind: AuditKindSchema,
    answer: answers,
    reportedAt: z.iso.date(),
  })
  .strict()
  .refine(
    (r) =>
      r.answer === 'COULD_NOT_FIND' ||
      (r.kind === 'OAUTH_GRANTS'
        ? ['ZERO', 'ONE_TO_FIVE', 'SIX_TO_TWENTY', 'OVER_TWENTY'].includes(r.answer)
        : ['YES', 'NO'].includes(r.answer)),
    'Answer does not match the structured question.',
  );
export const AuditReportsSchema = z
  .array(AuditReportSchema)
  .max(3)
  .refine((rs) => new Set(rs.map((r) => r.kind)).size === rs.length, 'Duplicate audit report.')
  .transform((rs) =>
    [...rs].sort(
      (a, b) => AuditKindSchema.options.indexOf(a.kind) - AuditKindSchema.options.indexOf(b.kind),
    ),
  );
export type AuditReport = z.infer<typeof AuditReportSchema>;
export function auditEvidence(input: AuditReport) {
  const r = AuditReportSchema.parse(input);
  const scope =
    r.kind === 'AD_PROFILE'
      ? 'Google personalized ads enabled'
      : r.kind === 'OFF_PLATFORM_ACTIVITY'
        ? 'Meta use of activity from other businesses enabled'
        : 'Third-party connections with access to your Google account';
  return EvidenceSchema.parse({
    id: `self-audit-${r.kind}`,
    claim: `You reported: ${scope} — ${auditAnswerLabels[r.answer]}.`,
    sourceKind: 'USER_REPORTED',
    scope: 'USER_SPECIFIC',
    sourceTitle: 'Your structured self-audit answer',
    url: null,
    excerpt: null,
    retrievedAt: r.reportedAt,
    reviewedAt: null,
    publishedAt: null,
    product: scope,
    region: 'Not assessed',
    conditions: 'Only the selected answer and report date are retained.',
    confidence: 'UNASSESSED',
    rationale:
      'The app recorded your answer; it did not inspect the account or verify the setting.',
    limitations:
      'Settings vary by account and region and can change. This self-report does not verify company holdings, disclosures, account ownership, or reduced exposure. It never contributes to a personal score.',
    isDemo: false,
  });
}
