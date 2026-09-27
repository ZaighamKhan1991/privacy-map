import { expect, it } from 'vitest';
import { catalog } from '../lib/data/catalog';
import { demo } from '../lib/data/demo';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { AuditReportSchema, AuditReportsSchema, auditEvidence } from '../lib/domain/self-audit';
import { workspaceChecks } from '../lib/domain/checks';
import { PersonalWorkspaceSchema, adoptSaved } from '../lib/import/workspace';
import { SavedSchema, savedRecord, restore } from '../lib/storage/adapter';
import { calculateScore } from '../lib/domain/scoring';
import { reviewedOwner, ownershipGroups, OWNER_UNKNOWN } from '../lib/domain/ownership';
import { knowledgeAmount, knowledgeStroke, knowledgeText } from '../lib/presentation/knowledge';

const report = AuditReportSchema.parse({
  kind: 'AD_PROFILE',
  answer: 'YES',
  reportedAt: '2026-09-13',
});
it('allows only question-bound enums and dates, rejecting identity fields and invented reports', () => {
  for (const input of [
    { ...report, answer: 'a@b.test' },
    { ...report, email: 'a@b.test' },
    { ...report, answer: 'ZERO' },
    { ...report, kind: 'OAUTH_GRANTS' },
    { ...report, reportedAt: 'today' },
  ])
    expect(AuditReportSchema.safeParse(input).success).toBe(false);
  expect(AuditReportsSchema.safeParse([report, report]).success).toBe(false);
  expect(
    PersonalWorkspaceSchema.safeParse({
      companyIds: [],
      progress: {},
      auditReports: [{ ...report, name: 'private' }],
    }).success,
  ).toBe(false);
});
it('records only self-reported evidence, never app-performed checks, and supports replacement/removal', () => {
  let state = workspaceReducer(initialState(), { type: 'AUDIT_REPORT', report });
  const ev = auditEvidence(report);
  expect(ev).toMatchObject({
    sourceKind: 'USER_REPORTED',
    scope: 'USER_SPECIFIC',
    confidence: 'UNASSESSED',
    url: null,
    excerpt: null,
    retrievedAt: '2026-09-13',
  });
  expect(ev.claim).toContain('You reported');
  expect(state.personal.companyIds).toEqual([]);
  expect(state.personal.checks).toBeUndefined();
  expect(workspaceChecks([], state.personal.auditReports).filter((c) => c.state === 'RUN')).toEqual(
    [],
  );
  expect(
    workspaceChecks([], state.personal.auditReports).find((c) => c.id === 'AD_PROFILE')?.state,
  ).toBe('USER_REPORTED');
  state = workspaceReducer(state, {
    type: 'AUDIT_REPORT',
    report: { ...report, answer: 'COULD_NOT_FIND' },
  });
  expect(state.personal.auditReports).toHaveLength(1);
  expect(workspaceChecks([], state.personal.auditReports).every((c) => c.state === 'NOT_RUN')).toBe(
    true,
  );
  state = workspaceReducer(state, { type: 'AUDIT_REMOVE', kind: 'AD_PROFILE' });
  expect(state.personal.auditReports).toEqual([]);
  state = workspaceReducer(state, { type: 'MODE', mode: 'demo' });
  expect(workspaceReducer(state, { type: 'AUDIT_REPORT', report })).toBe(state);
  expect(calculateScore('personal', catalog).score).toBeNull();
  expect(calculateScore('demo', demo).score).toBe(48);
  expect(calculateScore('demo', demo, 'ai').score).toBe(78);
});
it('does not widen older save scopes and round trips only explicitly consented audit enums', () => {
  const workspace = { companyIds: [], progress: {}, auditReports: [report] };
  for (const flags of [
    [false, false, false],
    [true, false, false],
    [true, true, false],
  ]) {
    const saved = savedRecord(workspace, ...(flags as [boolean, boolean, boolean]));
    expect(saved.auditReports).toBeUndefined();
    expect(SavedSchema.safeParse({ ...saved, auditReports: [report] }).success).toBe(false);
  }
  const saved = savedRecord(workspace, true, true, true);
  expect(saved.importConsentVersion).toBe(3);
  const storage = { getItem: () => JSON.stringify(saved), setItem: () => {}, removeItem: () => {} };
  expect(restore(storage)).toMatchObject({ audits: true, workspace: { auditReports: [report] } });
  const remote = { companyIds: [], progress: {} };
  expect(adoptSaved(workspace, remote, true, true, false).auditReports).toEqual([report]);
  expect(adoptSaved(workspace, remote, true, true, true).auditReports).toBeUndefined();
  expect(adoptSaved(remote, workspace, true, true, false).auditReports).toBeUndefined();
});
it('groups only source-reviewed catalog ownership without guessing from a domain or parent label', () => {
  const gmail = catalog.companies.find((c) => c.id === 'gmail')!;
  const linkedin = catalog.companies.find((c) => c.id === 'linkedin')!;
  const spotify = catalog.companies.find((c) => c.id === 'spotify')!;
  expect(reviewedOwner(gmail)?.parent).toBe('Google');
  expect(reviewedOwner(linkedin)?.parent).toBe('Microsoft');
  expect(reviewedOwner(spotify)).toBeNull();
  expect(reviewedOwner({ ...gmail, domain: 'lookalike.test' })).toBeNull();
  expect(reviewedOwner({ ...gmail, parent: 'Invented owner' })).toBeNull();
  expect(
    reviewedOwner({ ...gmail, id: 'discovered-gmail.com', reviewed: false } as never),
  ).toBeNull();
  expect(ownershipGroups([gmail, linkedin, spotify]).map((g) => g.owner)).toEqual([
    'Google',
    'Microsoft',
    OWNER_UNKNOWN,
  ]);
});
it('uses deduplicated holdings for stroke width, preserving the distinction from certainty', () => {
  expect(knowledgeAmount([])).toEqual({ count: 0, likely: 0, possible: 0, units: 0 });
  expect(knowledgeAmount(['CREDENTIAL_SAVED'])).toEqual({
    count: 1,
    likely: 1,
    possible: 0,
    units: 2,
  });
  expect(knowledgeAmount(['CREDENTIAL_SAVED', 'CREDENTIAL_SAVED'])).toEqual(
    knowledgeAmount(['CREDENTIAL_SAVED']),
  );
  expect(knowledgeStroke(2)).toBeGreaterThan(knowledgeStroke(1));
  expect(knowledgeStroke(100)).toBe(knowledgeStroke(8));
  expect(knowledgeText([])).toContain('does not mean safety');
  expect(knowledgeText(['CREDENTIAL_SAVED'])).toContain(
    '1 inferred holding · 1 Likely · 0 Possible',
  );
});
