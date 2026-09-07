import { Assessment, Dataset, ExposureFinding, Mode } from './models';

export const CALCULATION_VERSION = 'sample-1.0';
export const AI_WEIGHTS = { employer: 6, city: 4, education: 5, email: 12, phone: 23 } as const;
export const PRIVACY_WEIGHTS = { AI: 50, BROKER: 30, BREACH: 20 } as const;
export type ScoreResult = {
  score: number | null;
  isDemo: boolean;
  calculationVersion: string;
  coverage: { completed: number; total: number; label: string };
  deductions: { category: string; points: number; explanation: string }[];
  explanation: string;
};
export function eligibleFindings(
  findings: ExposureFinding[],
  assessments: Assessment[],
  data: Dataset,
) {
  const seen = new Set<string>();
  return [...findings]
    .sort((a, b) => a.id.localeCompare(b.id))
    .filter((f) => {
      const check = assessments.find((a) => a.id === f.assessmentId);
      const source = data.evidence.find((e) => e.id === f.evidenceId);
      const key = `${f.category}:${f.factKey.trim().toLowerCase()}`;
      if (
        !f.isDemo ||
        !f.identityMatched ||
        !f.supported ||
        check?.outcome !== 'FOUND' ||
        !check.checkedAt ||
        !check.isDemo ||
        !source?.isDemo ||
        source.scope !== 'USER_SPECIFIC' ||
        seen.has(key)
      )
        return false;
      seen.add(key);
      return true;
    });
}
export function calculateScore(
  mode: Mode,
  data: Dataset,
  kind: 'privacy' | 'ai' = 'privacy',
): ScoreResult {
  const checks = data.assessments.filter((a) => kind === 'privacy' || a.kind === 'AI');
  const planned = [
    ...Object.keys(AI_WEIGHTS).map((key) => `AI:${key}`),
    ...(kind === 'privacy'
      ? [
          ...data.companies
            .filter((c) => c.category === 'Data brokers')
            .map((c) => `BROKER:${c.name}`),
          'BREACH:breaches',
        ]
      : []),
  ];
  const completed = planned.filter((key) => {
    const matching = checks.filter((a) => `${a.kind}:${a.category}` === key);
    return (
      matching.length > 0 &&
      matching.every(
        (a) =>
          a.isDemo &&
          a.checkedAt &&
          (a.outcome === 'NOT_FOUND_IN_THIS_CHECK' ||
            (a.outcome === 'FOUND' && eligibleFindings(data.findings, [a], data).length > 0)),
      )
    );
  }).length;
  const total = mode === 'personal' ? checks.length : planned.length;
  const base: ScoreResult = {
    score: null,
    isDemo: mode === 'demo',
    calculationVersion: CALCULATION_VERSION,
    coverage: {
      completed: mode === 'demo' ? completed : 0,
      total,
      label:
        mode === 'personal'
          ? 'No exposure checks have run'
          : `${completed} of ${total} sample checks conclusive`,
    },
    deductions: [],
    explanation: 'Not assessed. A company list is not a privacy assessment.',
  };
  if (mode === 'personal') return base;
  const findings = eligibleFindings(data.findings, checks, data);
  const aiPoints = Object.entries(AI_WEIGHTS).reduce(
    (sum, [category, weight]) => sum + (findings.some((f) => f.category === category) ? weight : 0),
    0,
  );
  const deductions =
    kind === 'ai'
      ? Object.entries(AI_WEIGHTS)
          .filter(([category]) => findings.some((f) => f.category === category))
          .map(([category, points]) => ({
            category,
            points,
            explanation:
              'Counted once across sample systems; supported and identity-matched within the fiction.',
          }))
      : [
          {
            category: 'AI discoverability',
            points: Math.min(PRIVACY_WEIGHTS.AI, aiPoints),
            explanation: 'Category weights total at most 50 points; repeated facts count once.',
          },
          {
            category: 'Broker listings',
            points: Math.min(
              PRIVACY_WEIGHTS.BROKER,
              findings.filter((f) => f.category === 'broker').length * 15,
            ),
            explanation: '15 points per distinct supported sample listing, capped at 30.',
          },
          {
            category: 'Breaches',
            points: Math.min(
              PRIVACY_WEIGHTS.BREACH,
              findings.filter((f) => f.category === 'breach').length * 10,
            ),
            explanation:
              '10 points per distinct supported sample event, capped at 20. Unchecked here.',
          },
        ];
  const deduction = deductions.reduce((sum, d) => sum + d.points, 0);
  // No deductions with incomplete coverage is unknown, never an apparently clean 100.
  const score =
    total === 0 || (deduction === 0 && completed !== total)
      ? null
      : Math.max(0, Math.min(100, 100 - deduction));
  return {
    ...base,
    score,
    deductions,
    explanation:
      'Illustrative sample only. Higher means less observed exposure in these fictional checks. Missing checks are not evidence of safety; this is not a validated privacy rating.',
  };
}
