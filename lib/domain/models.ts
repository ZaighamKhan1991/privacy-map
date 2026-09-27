import { z } from 'zod';
import type { DiscoveredCompany, ImportWorkspace } from '../import/models';
import type { CheckRun } from './checks';
import type { AuditReport } from './self-audit';

export const ModeSchema = z.enum(['demo', 'personal']);
export type Mode = z.infer<typeof ModeSchema>;
export const CategorySchema = z.enum([
  'Email',
  'Shopping',
  'Social',
  'Travel',
  'Entertainment',
  'Everyday',
  'Data brokers',
]);
export type Category = z.infer<typeof CategorySchema>;
export const categories = CategorySchema.options;
export const HttpsUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && url.port === '';
    } catch {
      return false;
    }
  }, 'Only HTTPS URLs without credentials or custom ports are allowed.');
const DateSchema = z.iso.date().nullable();
export const EvidenceSchema = z
  .object({
    id: z.string().min(1),
    claim: z.string().min(1),
    sourceKind: z.enum(['USER_REPORTED', 'OFFICIAL_POLICY', 'OBSERVED', 'SIMULATED', 'UNREVIEWED']),
    scope: z.enum(['GENERAL_POLICY', 'USER_SPECIFIC']),
    sourceTitle: z.string().min(1),
    url: HttpsUrlSchema.nullable(),
    excerpt: z.string().nullable(),
    retrievedAt: DateSchema,
    reviewedAt: DateSchema,
    publishedAt: DateSchema,
    product: z.string(),
    region: z.string(),
    conditions: z.string().nullable(),
    confidence: z.enum(['DIRECT', 'CONDITIONAL', 'UNASSESSED']),
    rationale: z.string(),
    limitations: z.string(),
    isDemo: z.boolean(),
    observationMethod: z.enum(['MAIL_EXPORT', 'GMAIL_API', 'PASSWORD_CSV']).optional(),
  })
  .strict()
  .superRefine((e, ctx) => {
    if (
      e.observationMethod &&
      (e.sourceKind !== 'OBSERVED' || e.isDemo || e.scope !== 'USER_SPECIFIC')
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Mail provenance belongs to personal observations only.',
      });
    if (e.sourceKind === 'SIMULATED' && !e.isDemo)
      ctx.addIssue({ code: 'custom', message: 'Simulations are demo-only.' });
    if (
      e.sourceKind === 'OBSERVED' &&
      !e.isDemo &&
      (e.scope !== 'USER_SPECIFIC' ||
        !e.id.startsWith('imported-') ||
        e.url !== null ||
        e.excerpt !== null ||
        !e.retrievedAt ||
        e.reviewedAt !== null ||
        e.publishedAt !== null)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Personal observations must be minimal mail-discovery metadata.',
      });
    if (
      e.sourceKind === 'OFFICIAL_POLICY' &&
      (e.isDemo || e.scope !== 'GENERAL_POLICY' || !e.url || !e.reviewedAt || !e.excerpt)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Official facts need a reviewed general-policy source.',
      });
    if (e.sourceKind === 'USER_REPORTED' && (e.isDemo || e.scope !== 'USER_SPECIFIC'))
      ctx.addIssue({ code: 'custom', message: 'Self-reports describe personal selections only.' });
    if (
      e.isDemo &&
      e.url &&
      (!HttpsUrlSchema.safeParse(e.url).success || !new URL(e.url).hostname.endsWith('.example'))
    )
      ctx.addIssue({ code: 'custom', message: 'Fictional sources use reserved .example domains.' });
  });
export type Evidence = z.infer<typeof EvidenceSchema>;
export const PolicyFactSchema = z
  .object({
    id: z.string(),
    companyId: z.string(),
    question: z.string(),
    value: z.enum(['Yes', 'No', 'Conditional', 'Unknown']),
    dataCategory: z.string(),
    explanation: z.string(),
    evidenceId: z.string(),
    recipientCategory: z.enum(['Advertising partners', 'Service providers']).nullable(),
  })
  .strict();
export type PolicyFact = z.infer<typeof PolicyFactSchema>;
export const CompanySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    parent: z.string(),
    category: CategorySchema,
    domain: z.string(),
    isDemo: z.boolean(),
  })
  .strict();
export type Company = z.infer<typeof CompanySchema>;
export type WorkspaceCompany = Company | DiscoveredCompany;
export const ActionSchema = z
  .object({
    id: z.string(),
    companyId: z.string(),
    title: z.string(),
    description: z.string(),
    instructions: z.array(z.string()).min(1),
    url: HttpsUrlSchema.nullable(),
    evidenceId: z.string(),
    isDemo: z.boolean(),
  })
  .strict()
  .refine((a) => !a.isDemo || a.url === null, 'Demo actions must stay local.');
export type PrivacyAction = z.infer<typeof ActionSchema>;
export const ActionStatusSchema = z.enum(['NOT_STARTED', 'OPENED', 'OPEN_REQUESTED', 'DONE']);
export type ActionStatus = z.infer<typeof ActionStatusSchema>;
export const actionLabels: Record<ActionStatus, string> = {
  NOT_STARTED: 'Not started',
  OPENED: 'Opened',
  OPEN_REQUESTED: 'Opening requested — not verified',
  DONE: 'Marked done by you',
};
export const OutcomeSchema = z.enum([
  'NOT_RUN',
  'FOUND',
  'NOT_FOUND_IN_THIS_CHECK',
  'INCONCLUSIVE',
  'ERROR',
]);
export type Outcome = z.infer<typeof OutcomeSchema>;
export const assessmentLabels: Record<Outcome, string> = {
  NOT_RUN: 'Not checked',
  FOUND: 'Found in sample',
  NOT_FOUND_IN_THIS_CHECK: 'Not found in this sample check',
  INCONCLUSIVE: 'Inconclusive',
  ERROR: 'Check failed',
};
export const FindingSchema = z
  .object({
    id: z.string(),
    assessmentId: z.string(),
    category: z.enum(['employer', 'city', 'education', 'email', 'phone', 'broker', 'breach']),
    factKey: z.string(),
    title: z.string(),
    detail: z.string(),
    evidenceId: z.string(),
    identityMatched: z.boolean(),
    supported: z.boolean(),
    isDemo: z.boolean(),
  })
  .strict();
export type ExposureFinding = z.infer<typeof FindingSchema>;
export const AssessmentSchema = z
  .object({
    id: z.string(),
    kind: z.enum(['AI', 'BROKER', 'BREACH']),
    category: z.string(),
    system: z.string(),
    outcome: OutcomeSchema,
    checkedAt: DateSchema,
    explanation: z.string(),
    evidenceId: z.string().nullable(),
    isDemo: z.boolean(),
  })
  .strict()
  .refine(
    (a) => a.outcome !== 'NOT_RUN' || a.checkedAt === null,
    'Unrun checks have no check date.',
  );
export type Assessment = z.infer<typeof AssessmentSchema>;
export const RelationshipSchema = z
  .object({
    id: z.string(),
    from: z.string(),
    to: z.string(),
    kind: z.enum([
      'USER_ADDED',
      'IMPORTED_CANDIDATE',
      'SAMPLE_OBSERVED',
      'POLICY_DECLARED',
      'UNKNOWN',
    ]),
    evidenceId: z.string(),
    isDemo: z.boolean(),
  })
  .strict();
export type Relationship = z.infer<typeof RelationshipSchema>;
export type Workspace = {
  companyIds: string[];
  progress: Record<string, ActionStatus>;
  imports?: ImportWorkspace;
  checks?: CheckRun[];
  auditReports?: AuditReport[];
};
export type Dataset = {
  companies: Company[];
  evidence: Evidence[];
  facts: PolicyFact[];
  actions: PrivacyAction[];
  assessments: Assessment[];
  findings: ExposureFinding[];
};

export function validateDataset(data: Dataset, mode: Mode): Dataset {
  const parsed = z
    .object({
      companies: z.array(CompanySchema),
      evidence: z.array(EvidenceSchema),
      facts: z.array(PolicyFactSchema),
      actions: z.array(ActionSchema),
      assessments: z.array(AssessmentSchema),
      findings: z.array(FindingSchema),
    })
    .strict()
    .parse(data);
  if (mode === 'personal' && parsed.evidence.some((e) => e.sourceKind === 'OBSERVED'))
    throw new Error('Imported observations belong to workspace state, not the bundled catalog.');
  for (const records of Object.values(parsed)) {
    if (new Set(records.map((r) => r.id)).size !== records.length)
      throw new Error('Duplicate dataset IDs.');
    for (const record of records)
      if ('isDemo' in record && record.isDemo !== (mode === 'demo'))
        throw new Error('Mixed workspace data.');
  }
  const evidence = new Map(parsed.evidence.map((e) => [e.id, e]));
  for (const item of [...parsed.facts, ...parsed.actions, ...parsed.findings]) {
    if (!evidence.has(item.evidenceId)) throw new Error('Missing evidence.');
    if ('companyId' in item && !parsed.companies.some((c) => c.id === item.companyId))
      throw new Error('Unknown company.');
  }
  for (const fact of parsed.facts) {
    const source = evidence.get(fact.evidenceId)!;
    if (source.scope !== 'GENERAL_POLICY') throw new Error('Policy scope required.');
    if (!source.id.startsWith(`${fact.companyId}-`))
      throw new Error('Policy evidence must belong to its company.');
  }
  for (const action of parsed.actions)
    if (!evidence.get(action.evidenceId)!.id.startsWith(`${action.companyId}-`))
      throw new Error('Action evidence must belong to its company.');
  for (const finding of parsed.findings) {
    if (
      evidence.get(finding.evidenceId)?.scope !== 'USER_SPECIFIC' ||
      !parsed.assessments.some((a) => a.id === finding.assessmentId)
    )
      throw new Error('Finding needs a scoped assessment.');
  }
  for (const a of parsed.assessments)
    if (a.evidenceId && !evidence.has(a.evidenceId))
      throw new Error('Missing assessment evidence.');
  if (
    mode === 'personal' &&
    (parsed.findings.length || parsed.assessments.some((a) => a.outcome !== 'NOT_RUN'))
  )
    throw new Error('Personal scanning is unavailable.');
  return parsed;
}
