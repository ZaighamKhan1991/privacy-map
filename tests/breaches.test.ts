import { expect, it } from 'vitest';
import { breachSnapshot } from '../lib/data/breaches';
import { BreachSnapshot, BreachSnapshotSchema, trimBreaches } from '../lib/domain/breach-schema';
import { checkCompanyBreaches, CompanyBreachCheckSchema } from '../lib/domain/breaches';
import { catalog } from '../lib/data/catalog';
import { validateDataset } from '../lib/domain/models';
import { calculateScore } from '../lib/domain/scoring';

export const sampleBreaches: BreachSnapshot = {
  retrievedAt: '2026-09-09',
  breaches: [
    {
      name: 'Acme',
      title: 'Acme',
      domain: 'acme.example',
      breachDate: '2020-01-02',
      dataClasses: ['Email addresses'],
      isVerified: true,
    },
  ],
};
const company = { ...catalog.companies[0]!, id: 'test-company', domain: 'acme.example' };
it('bundles strictly validated, uniquely named public metadata only', () => {
  expect(BreachSnapshotSchema.safeParse(breachSnapshot).success).toBe(true);
  expect(breachSnapshot.breaches.length).toBeGreaterThan(100);
  expect(Object.keys(breachSnapshot.breaches[0]!)).toEqual([
    'name',
    'title',
    'domain',
    'breachDate',
    'dataClasses',
    'isVerified',
  ]);
});
it('matches exact domains only and records explicit, dated non-matches', () => {
  const check = checkCompanyBreaches(company, sampleBreaches)!;
  expect(check.assessment).toMatchObject({
    kind: 'BREACH',
    outcome: 'FOUND',
    checkedAt: sampleBreaches.retrievedAt,
  });
  expect(check.findings[0]).toMatchObject({
    identityMatched: false,
    supported: true,
    isDemo: false,
  });
  for (const domain of ['sub.acme.example', 'acme.example.co', 'unrelated.example']) {
    const miss = checkCompanyBreaches({ ...company, domain }, sampleBreaches)!;
    expect(miss.assessment).toMatchObject({
      outcome: 'NOT_FOUND_IN_THIS_CHECK',
      checkedAt: sampleBreaches.retrievedAt,
    });
    expect(miss.findings).toEqual([]);
  }
  expect(checkCompanyBreaches({ ...company, isDemo: true }, sampleBreaches)).toBeNull();
});
it('filters retired, spam, fabricated, missing-domain, malware, and stealer-log reports before bundling', () => {
  const raw = {
    Name: 'Acme',
    Title: 'Acme',
    Domain: 'acme.example',
    BreachDate: '2020-01-02',
    DataClasses: ['Email addresses'],
    IsVerified: true,
    IsRetired: false,
    IsSpamList: false,
    IsFabricated: false,
  };
  const excluded = ['IsRetired', 'IsSpamList', 'IsFabricated', 'IsMalware', 'IsStealerLog'].map(
    (flag) => ({ ...raw, [flag]: true }),
  );
  expect(trimBreaches([...excluded, { ...raw, Domain: '' }, raw])).toEqual(sampleBreaches.breaches);
  expect(trimBreaches([{ ...raw, IsVerified: false }])[0]?.isVerified).toBe(false);
});
it('cannot turn a company match into verified personal exposure or relax catalog validation', () => {
  const check = checkCompanyBreaches(company, sampleBreaches)!;
  expect(
    CompanyBreachCheckSchema.safeParse({
      ...check,
      findings: [{ ...check.findings[0], identityMatched: true }],
    }).success,
  ).toBe(false);
  expect(() =>
    validateDataset(
      {
        ...catalog,
        assessments: [...catalog.assessments, { ...check.assessment, evidenceId: null }],
      },
      'personal',
    ),
  ).toThrow();
  expect(calculateScore('personal', catalog).score).toBeNull();
  const unverified = checkCompanyBreaches(company, {
    ...sampleBreaches,
    breaches: [{ ...sampleBreaches.breaches[0]!, isVerified: false }],
  })!;
  expect(unverified.findings[0]?.supported).toBe(false);
});
