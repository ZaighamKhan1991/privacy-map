import {
  Assessment,
  Category,
  Company,
  Evidence,
  ExposureFinding,
  validateDataset,
} from '../domain/models';

const seeds: [string, string, Category][] = [
  ['postleaf', 'Postleaf Mail', 'Email'],
  ['cloudpost', 'Cloudpost', 'Email'],
  ['letterbox', 'Letterbox Lane', 'Email'],
  ['marketfern', 'Marketfern', 'Shopping'],
  ['parcelgrove', 'Parcel Grove', 'Shopping'],
  ['littlebasket', 'Little Basket', 'Shopping'],
  ['commonroom', 'Commonroom', 'Social'],
  ['workbranch', 'Workbranch', 'Social'],
  ['photomeadow', 'Photo Meadow', 'Social'],
  ['roamly', 'Roamly', 'Travel'],
  ['wayfarer', 'Wayfarer Stays', 'Travel'],
  ['weekend', 'Weekend Railway & Holiday Club', 'Travel'],
  ['soundnest', 'Soundnest', 'Entertainment'],
  ['screenpond', 'Screenpond', 'Entertainment'],
  ['pagepath', 'Pagepath', 'Entertainment'],
  ['mossfit', 'Mossfit', 'Everyday'],
  ['sunnytable', 'Sunny Table', 'Everyday'],
  ['notefield', 'Notefield', 'Everyday'],
  ['cedarindex', 'Cedar Index', 'Data brokers'],
  ['openledger', 'Open Ledger', 'Data brokers'],
];
const companies: Company[] = seeds.map(([id, name, category]) => ({
  id: `demo-${id}`,
  name,
  parent: `${name} (fictional)`,
  category,
  domain: `${id}.example`,
  isDemo: true,
}));
const evidence: Evidence[] = [];
function sample(
  id: string,
  claim: string,
  scope: Evidence['scope'],
  product: string,
  excerpt: string,
  conditions: string | null = null,
): string {
  evidence.push({
    id,
    claim,
    sourceKind: 'SIMULATED',
    scope,
    sourceTitle: `${product} — fictional example source`,
    url: `https://${product.toLowerCase().replace(/[^a-z]/g, '') || 'sample'}.example/source`,
    excerpt,
    retrievedAt: '2026-08-20',
    reviewedAt: '2026-08-20',
    publishedAt: null,
    product,
    region: 'Fictional example region',
    conditions,
    confidence: conditions ? 'CONDITIONAL' : 'DIRECT',
    rationale:
      'Supported only within the authored sample scenario. No real system or person was checked.',
    limitations:
      'Entirely invented for demonstration. This source is shown locally; its reserved domain is not a live service.',
    isDemo: true,
  });
  return id;
}
const facts = companies.map((c) => ({
  id: `${c.id}-policy`,
  companyId: c.id,
  question: 'Data shared with service providers?',
  value: 'Conditional' as const,
  dataCategory:
    c.category === 'Email' ? 'Account and delivery metadata' : 'Account and usage information',
  explanation:
    'In this fictional policy, operational information may be shared with service providers to deliver the service.',
  evidenceId: sample(
    `${c.id}-policy`,
    'Sample policy permits operational sharing with service providers.',
    'GENERAL_POLICY',
    c.name,
    'Example: we may use service providers to operate our service.',
    'Only for operating the fictional service; no individual transfer has been observed.',
  ),
  recipientCategory: 'Service providers' as const,
}));
for (const c of companies)
  sample(
    `${c.id}-relationship`,
    `Sample observation links the fictional subject to ${c.name}.`,
    'USER_SPECIFIC',
    c.name,
    c.category === 'Data brokers'
      ? 'Example listing matches the fictional profile in this scenario.'
      : 'Example service activity appears in the fictional scenario.',
  );
const actions = companies.map((c) => ({
  id: `${c.id}-action`,
  companyId: c.id,
  title:
    c.category === 'Data brokers'
      ? `Review the sample ${c.name} listing`
      : `Review ${c.name} privacy controls`,
  description:
    'Practice reviewing a privacy control using local simulated instructions. No request will be sent.',
  instructions: [
    'Example: open the fictional account’s privacy settings.',
    'Example: review public visibility and optional sharing.',
    'Record sample progress below. No real account, deletion, or exposure is changed.',
  ],
  url: null,
  evidenceId: `${c.id}-policy`,
  isDemo: true,
}));
const assessments: Assessment[] = [];
const findings: ExposureFinding[] = [];
const ai: [string, Assessment['outcome'], string, string][] = [
  [
    'employer',
    'FOUND',
    'Works at Meadow Studio',
    'A fictional public profile matches the scenario identity.',
  ],
  [
    'city',
    'FOUND',
    'Lives in Harbor City',
    'A fictional community profile lists the same scenario subject.',
  ],
  [
    'education',
    'INCONCLUSIVE',
    'Education claim could not be matched',
    'A same-name profile lacks enough identity context. This claim is not counted.',
  ],
  [
    'email',
    'FOUND',
    'Public contact address',
    'hello@subject.example appears on the fictional subject’s portfolio.',
  ],
  [
    'phone',
    'NOT_FOUND_IN_THIS_CHECK',
    'No phone found in this sample check',
    'The limited fictional sources did not show a phone. This does not prove absence elsewhere.',
  ],
];
for (const [category, outcome, title, detail] of ai) {
  const id = `demo-ai-${category}`;
  const evidenceId = sample(
    id,
    `${title}. ${detail}`,
    'USER_SPECIFIC',
    'Sample AI system A',
    `Fictional source: ${detail}`,
  );
  assessments.push({
    id,
    kind: 'AI',
    category,
    system: 'Sample AI system A',
    outcome,
    checkedAt: '2026-08-20',
    explanation: detail,
    evidenceId,
    isDemo: true,
  });
  if (outcome !== 'NOT_FOUND_IN_THIS_CHECK')
    findings.push({
      id,
      assessmentId: id,
      category: category as ExposureFinding['category'],
      factKey: `subject:${category}`,
      title,
      detail,
      evidenceId,
      identityMatched: outcome === 'FOUND',
      supported: outcome === 'FOUND',
      isDemo: true,
    });
}
// A repeated fact illustrates deduplication across sample systems.
const repeatId = 'demo-ai-employer-b';
const repeatedEmployer = findings.find((f) => f.id === 'demo-ai-employer')!;
const repeatDetail = 'Sample AI system B repeats the same sourced fictional employer fact.';
const repeatEvidenceId = sample(
  repeatId,
  repeatDetail,
  'USER_SPECIFIC',
  'Sample AI system B',
  `Fictional source: ${repeatedEmployer.detail}`,
);
assessments.push({
  id: repeatId,
  kind: 'AI',
  category: 'employer',
  system: 'Sample AI system B',
  outcome: 'FOUND',
  checkedAt: '2026-08-20',
  explanation: repeatDetail,
  evidenceId: repeatEvidenceId,
  isDemo: true,
});
findings.push({
  ...repeatedEmployer,
  id: 'demo-ai-employer-repeat',
  assessmentId: repeatId,
  evidenceId: repeatEvidenceId,
  detail: repeatDetail,
});
for (const c of companies.filter((c) => c.category === 'Data brokers')) {
  const id = `${c.id}-check`;
  const evidenceId = `${c.id}-relationship`;
  assessments.push({
    id,
    kind: 'BROKER',
    category: c.name,
    system: 'Sample directory check',
    outcome: 'FOUND',
    checkedAt: '2026-08-20',
    explanation:
      'A fictional directory listing matches the scenario identity. No upstream transfer is established.',
    evidenceId,
    isDemo: true,
  });
  findings.push({
    id,
    assessmentId: id,
    category: 'broker',
    factKey: c.id,
    title: `Sample listing at ${c.name}`,
    detail:
      'A fictional public profile contains sample contact information. This does not show which service supplied it.',
    evidenceId,
    identityMatched: true,
    supported: true,
    isDemo: true,
  });
}
assessments.push({
  id: 'demo-breach',
  kind: 'BREACH',
  category: 'breaches',
  system: 'Unavailable provider',
  outcome: 'NOT_RUN',
  checkedAt: null,
  explanation: 'Even this scenario does not include a breach check.',
  evidenceId: null,
  isDemo: true,
});
export const demo = validateDataset(
  { companies, evidence, facts, actions, assessments, findings },
  'demo',
);
