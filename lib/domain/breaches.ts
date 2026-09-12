import { z } from 'zod';
import { breachSnapshot } from '../data/breaches';
import { BreachSchema, BreachSnapshot, BreachSnapshotSchema } from './breach-schema';
import { AssessmentSchema, FindingSchema, WorkspaceCompany } from './models';

export const BREACH_DISCLAIMER =
  'Whether your information was included is not known — this app did not check your address against the breach.';
export const BREACH_SOURCE_URL = 'https://haveibeenpwned.com/';
const BreachSourceSchema = z
  .object({
    id: z.string().min(1),
    provider: z.literal('Have I Been Pwned'),
    url: z.literal(BREACH_SOURCE_URL),
    retrievedAt: z.iso.date(),
    record: BreachSchema,
  })
  .strict();
export const CompanyBreachCheckSchema = z
  .object({
    companyId: z.string().min(1),
    domain: BreachSchema.shape.domain,
    listSize: z.number().int().positive(),
    assessment: AssessmentSchema,
    sources: z.array(BreachSourceSchema),
    findings: z.array(FindingSchema),
  })
  .strict()
  .superRefine((check, ctx) => {
    const a = check.assessment;
    if (
      a.kind !== 'BREACH' ||
      a.isDemo ||
      !a.checkedAt ||
      a.category !== check.domain ||
      a.id !== `breach-check-${check.companyId}` ||
      a.outcome !== (check.sources.length ? 'FOUND' : 'NOT_FOUND_IN_THIS_CHECK') ||
      check.findings.length !== check.sources.length ||
      check.listSize < check.sources.length ||
      new Set(check.sources.map((s) => s.id)).size !== check.sources.length ||
      a.evidenceId !== (check.sources[0]?.id ?? null) ||
      check.sources.some(
        (s) =>
          s.record.domain !== check.domain ||
          s.retrievedAt !== a.checkedAt ||
          s.id !== `hibp-${s.record.name}`,
      ) ||
      check.findings.some(
        (f, i) =>
          f.assessmentId !== a.id ||
          f.id !== `${a.id}-${check.sources[i]?.record.name}` ||
          f.factKey !== `${check.domain}:${check.sources[i]?.record.name}` ||
          f.evidenceId !== check.sources[i]?.id ||
          f.isDemo ||
          f.identityMatched ||
          f.category !== 'breach' ||
          f.supported !== check.sources[i]?.record.isVerified,
      )
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Company history must stay separate from personal breach exposure.',
      });
  });
export type CompanyBreachCheck = z.infer<typeof CompanyBreachCheckSchema>;
export function checkCompanyBreaches(
  company: WorkspaceCompany,
  snapshot: BreachSnapshot = breachSnapshot,
): CompanyBreachCheck | null {
  if (company.isDemo) return null;
  const list = snapshot === breachSnapshot ? snapshot : BreachSnapshotSchema.parse(snapshot);
  // Sender candidates are already reduced. Do not reduce source domains or walk subdomains.
  const matches = list.breaches.filter((b) => b.domain === company.domain);
  const id = `breach-check-${company.id}`;
  const sources = matches.map((record) => ({
    id: `hibp-${record.name}`,
    provider: 'Have I Been Pwned' as const,
    url: BREACH_SOURCE_URL,
    retrievedAt: list.retrievedAt,
    record,
  }));
  return CompanyBreachCheckSchema.parse({
    companyId: company.id,
    domain: company.domain,
    listSize: list.breaches.length,
    sources,
    assessment: {
      id,
      kind: 'BREACH',
      category: company.domain,
      system: 'Bundled Have I Been Pwned company-domain list',
      outcome: matches.length ? 'FOUND' : 'NOT_FOUND_IN_THIS_CHECK',
      checkedAt: list.retrievedAt,
      explanation: matches.length
        ? 'Exact company-domain matches in a public breach list; personal inclusion was not checked.'
        : `No exact domain match in ${list.breaches.length} records retrieved ${list.retrievedAt}. This does not establish that no breach occurred.`,
      evidenceId: sources[0]?.id ?? null,
      isDemo: false,
    },
    findings: sources.map((source) => ({
      id: `${id}-${source.record.name}`,
      assessmentId: id,
      category: 'breach',
      factKey: `${company.domain}:${source.record.name}`,
      title: `${source.record.title}: ${source.record.isVerified ? 'reported company breach' : 'unverified breach report'}`,
      detail: BREACH_DISCLAIMER,
      evidenceId: source.id,
      identityMatched: false,
      supported: source.record.isVerified,
      isDemo: false,
    })),
  });
}
