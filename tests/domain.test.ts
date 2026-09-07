import { describe, expect, it } from 'vitest';
import { catalog } from '../lib/data/catalog';
import { demo } from '../lib/data/demo';
import { Assessment, EvidenceSchema, HttpsUrlSchema, validateDataset } from '../lib/domain/models';
import { calculateScore, eligibleFindings } from '../lib/domain/scoring';
import {
  addedEvidence,
  companyRelationships,
  graphNodes,
  graphLayout,
  MIN_GRAPH_EDGE,
  validateRelationship,
} from '../lib/domain/graph';
import { initialState, workspaceCounts, workspaceReducer } from '../lib/domain/workspace';

describe('dataset and evidence boundaries', () => {
  it('rejects another company’s fact and action evidence', () => {
    expect(() =>
      validateDataset(
        { ...catalog, facts: [{ ...catalog.facts[0]!, companyId: 'netflix' }] },
        'personal',
      ),
    ).toThrow('Policy evidence must belong');
    expect(() =>
      validateDataset(
        { ...catalog, actions: [{ ...catalog.actions[0]!, companyId: 'spotify' }] },
        'personal',
      ),
    ).toThrow('Action evidence must belong');
  });
  it('retains operative source language and conditions for the corrected evidence', () => {
    const source = (id: string) => catalog.evidence.find((e) => e.id === id)!;
    expect(source('proton-metadata').excerpt).toMatch(/have access.*sender and recipient/);
    expect(source('spotify-public-playlists').excerpt).toMatch(/playlist.*show up for other users/);
    expect(source('spotify-controls').excerpt).toMatch(/control tailored advertising/);
    expect(source('gmail-controls').url).toBe(
      'https://myaccount.google.com/intro/data-and-privacy',
    );
    expect(source('gmail-controls').excerpt).toContain('sign in to your Google Account');
    const advertising = source('spotify-advertising');
    expect(advertising.excerpt).toMatch(/advertising partners can deliver/);
    expect(advertising.conditions).toContain('under 18');
    for (const e of catalog.evidence.filter((e) => e.sourceKind === 'OFFICIAL_POLICY'))
      expect(e.excerpt!.split(/\s+/).length).toBeGreaterThanOrEqual(6);
  });
  it('validates both complete bundled datasets and keeps identities disjoint', () => {
    expect(validateDataset(demo, 'demo')).toEqual(demo);
    expect(validateDataset(catalog, 'personal')).toEqual(catalog);
    expect(catalog.companies).toHaveLength(12);
    expect(demo.companies).toHaveLength(20);
    expect(catalog.companies.some((c) => demo.companies.some((d) => d.id === c.id))).toBe(false);
    expect(
      new Set(catalog.facts.filter((f) => f.value !== 'Unknown').map((f) => f.companyId)).size,
    ).toBeGreaterThanOrEqual(3);
  });
  it('rejects simulated evidence and findings in personal data', () => {
    expect(() =>
      validateDataset(
        { ...catalog, evidence: [...catalog.evidence, demo.evidence[0]!] },
        'personal',
      ),
    ).toThrow();
    expect(() => validateDataset({ ...catalog, findings: demo.findings }, 'personal')).toThrow();
  });
  it('rejects official claims with personal scope, unknown fields, or invented dates', () => {
    const e = catalog.evidence[0]!;
    expect(EvidenceSchema.safeParse({ ...e, scope: 'USER_SPECIFIC' }).success).toBe(false);
    expect(EvidenceSchema.safeParse({ ...e, certainty: 99 }).success).toBe(false);
    expect(EvidenceSchema.safeParse({ ...e, reviewedAt: 'yesterday' }).success).toBe(false);
    expect(EvidenceSchema.safeParse({ ...e, reviewedAt: null }).success).toBe(false);
  });
  it('keeps unknown sources nullable, unassessed, and free of invented links', () => {
    for (const e of catalog.evidence.filter((e) => e.sourceKind === 'UNREVIEWED')) {
      expect(e.reviewedAt).toBeNull();
      expect(e.url).toBeNull();
      expect(e.excerpt).toBeNull();
      expect(e.confidence).toBe('UNASSESSED');
    }
  });
  it('rejects invalid and misleading source URL schemes', () => {
    for (const url of [
      'javascript:alert(1)',
      'http://example.com',
      'data:text/html,test',
      'https://me:secret@example.com',
      'https://example.com:444',
      '/local',
    ])
      expect(HttpsUrlSchema.safeParse(url).success).toBe(false);
    expect(HttpsUrlSchema.safeParse('https://proton.me/mail/privacy-policy').success).toBe(true);
    expect(
      EvidenceSchema.safeParse({ ...demo.evidence[0], url: 'https://real-company.com' }).success,
    ).toBe(false);
  });
  it('rejects broken references and personal exposure success', () => {
    expect(() =>
      validateDataset(
        { ...catalog, facts: [{ ...catalog.facts[0]!, evidenceId: 'missing' }] },
        'personal',
      ),
    ).toThrow();
    expect(() =>
      validateDataset(
        {
          ...catalog,
          assessments: [{ ...catalog.assessments[0]!, outcome: 'FOUND', checkedAt: '2026-08-20' }],
        },
        'personal',
      ),
    ).toThrow();
  });
});
describe('sample scoring', () => {
  it('models two independent sample systems for the repeated employer finding', () => {
    const findings = demo.findings.filter((f) => f.category === 'employer');
    expect(new Set(findings.map((f) => f.assessmentId)).size).toBe(2);
    expect(new Set(findings.map((f) => f.evidenceId)).size).toBe(2);
    expect(
      findings.map((f) => demo.assessments.find((a) => a.id === f.assessmentId)!.system),
    ).toEqual(['Sample AI system A', 'Sample AI system B']);
  });
  it('is deterministic, bounded, and versioned', () => {
    for (const kind of ['ai', 'privacy'] as const) {
      const result = calculateScore('demo', demo, kind);
      expect(result).toEqual(
        calculateScore('demo', { ...demo, findings: [...demo.findings].reverse() }, kind),
      );
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.calculationVersion).toBe('sample-1.0');
      expect(result.isDemo).toBe(true);
    }
  });
  it('deduplicates repeated facts and caps each category', () => {
    const result = calculateScore('demo', demo);
    expect(result).toEqual(
      calculateScore('demo', { ...demo, findings: [...demo.findings, ...demo.findings] }),
    );
    const many = {
      ...demo,
      findings: Array.from({ length: 100 }, (_, i) => ({
        ...demo.findings.find((f) => f.category === 'broker')!,
        id: `b-${i}`,
        factKey: `listing-${i}`,
      })),
    };
    expect(
      calculateScore('demo', many).deductions.find((d) => d.category === 'Broker listings')?.points,
    ).toBe(30);
  });
  it('uses the exact documented deduction formula', () => {
    expect(calculateScore('demo', demo).score).toBe(48);
    expect(calculateScore('demo', demo, 'ai').score).toBe(78);
    expect(calculateScore('demo', demo).coverage).toMatchObject({ completed: 6, total: 8 });
    expect(calculateScore('demo', demo, 'ai').coverage).toMatchObject({ completed: 4, total: 5 });
  });
  it('does not count identity mismatches, unsupported facts, or general policies', () => {
    expect(
      eligibleFindings(demo.findings, demo.assessments, demo).some(
        (f) => f.category === 'education',
      ),
    ).toBe(false);
    const first = demo.findings[0]!;
    for (const changed of [
      { ...first, identityMatched: false },
      { ...first, supported: false },
      { ...first, evidenceId: demo.facts[0]!.evidenceId },
    ])
      expect(eligibleFindings([changed], demo.assessments, demo)).toHaveLength(0);
  });
  it.each(['NOT_RUN', 'ERROR', 'INCONCLUSIVE'] as const)(
    'does not convert %s into a clean score',
    (outcome) => {
      const data = {
        ...demo,
        findings: [],
        assessments: demo.assessments.map((a) => ({
          ...a,
          outcome,
          checkedAt: outcome === 'NOT_RUN' ? null : a.checkedAt,
        })),
      };
      expect(calculateScore('demo', data).score).toBeNull();
      expect(calculateScore('demo', data).coverage.completed).toBe(0);
    },
  );
  it('does not normalize missing checks or incomplete unsupported FOUND outcomes to 100', () => {
    expect(calculateScore('demo', { ...demo, findings: [], assessments: [] }).score).toBeNull();
    expect(
      calculateScore('demo', {
        ...demo,
        findings: [],
        assessments: demo.assessments.map((a) => ({ ...a, outcome: 'FOUND' as const })),
      }).score,
    ).toBeNull();
    expect(
      calculateScore('demo', { ...demo, assessments: demo.assessments.slice(0, 1) }).coverage.total,
    ).toBe(8);
  });
  it('allows a complete illustrative 100 only for conclusive sample checks without findings', () => {
    const assessments: Assessment[] = demo.assessments.map((a) => ({
      ...a,
      outcome: 'NOT_FOUND_IN_THIS_CHECK',
      checkedAt: '2026-08-20',
    }));
    expect(calculateScore('demo', { ...demo, findings: [], assessments }).score).toBe(100);
  });
  it('always returns unassessed personal scores, even if handed sample fixtures', () => {
    expect(calculateScore('personal', catalog).score).toBeNull();
    expect(calculateScore('personal', demo).score).toBeNull();
    expect(calculateScore('personal', demo, 'ai').isDemo).toBe(false);
  });
});
describe('workspace state and action progress', () => {
  it('rejects demo and stale-mode personal edits without losing selections or progress', () => {
    const personal = { companyIds: ['gmail'], progress: { 'gmail-controls': 'DONE' as const } };
    const state = { ...initialState(), mode: 'demo' as const, personal };
    for (const type of ['ADD', 'REMOVE'] as const) {
      for (const mode of ['personal', 'demo'] as const) {
        expect(
          workspaceReducer(state, { type, mode, companyId: type === 'ADD' ? 'spotify' : 'gmail' }),
        ).toBe(state);
      }
      const activePersonal = { ...state, mode: 'personal' as const };
      expect(workspaceReducer(activePersonal, { type, mode: 'demo', companyId: 'gmail' })).toBe(
        activePersonal,
      );
    }
  });
  it('adds and removes selections, prevents duplicates, and rejects demo IDs', () => {
    let s = initialState();
    s = workspaceReducer(s, { type: 'ADD', mode: 'personal', companyId: 'gmail' });
    s = workspaceReducer(s, { type: 'ADD', mode: 'personal', companyId: 'gmail' });
    s = workspaceReducer(s, { type: 'ADD', mode: 'personal', companyId: 'demo-postleaf' });
    expect(s.personal.companyIds).toEqual(['gmail']);
    s = workspaceReducer(s, { type: 'REMOVE', mode: 'personal', companyId: 'gmail' });
    expect(s.personal.companyIds).toEqual([]);
  });
  it('derives counts and never mixes progress between modes', () => {
    let s = workspaceReducer(initialState(), { type: 'ADD', mode: 'personal', companyId: 'gmail' });
    s = workspaceReducer(s, {
      type: 'ACTION',
      mode: 'personal',
      actionId: 'gmail-controls',
      status: 'DONE',
    });
    s = workspaceReducer(s, { type: 'MODE', mode: 'demo' });
    expect(workspaceCounts(s.personal, catalog)).toEqual({
      companies: 1,
      actions: 1,
      done: 1,
      reviewedPolicies: 1,
    });
    expect(workspaceCounts(s.demo, demo)).toMatchObject({ companies: 20, actions: 20, done: 0 });
    s = workspaceReducer(s, {
      type: 'ACTION',
      mode: 'personal',
      actionId: 'demo-postleaf-action',
      status: 'DONE',
    });
    expect(s.personal.progress).toEqual({ 'gmail-controls': 'DONE' });
  });
  it('supports opened, done, reopening and undo without claiming verification', () => {
    let s = workspaceReducer(initialState(), { type: 'ADD', mode: 'personal', companyId: 'gmail' });
    for (const status of [
      'OPEN_REQUESTED',
      'OPENED',
      'NOT_STARTED',
      'DONE',
      'NOT_STARTED',
    ] as const) {
      s = workspaceReducer(s, {
        type: 'ACTION',
        mode: 'personal',
        actionId: 'gmail-controls',
        status,
      });
      expect(s.personal.progress['gmail-controls']).toBe(status);
    }
    expect(calculateScore('personal', catalog).score).toBeNull();
  });
  it('keeps self-marked completion when instructions are opened again', () => {
    let s = workspaceReducer(initialState(), {
      type: 'ACTION',
      mode: 'demo',
      actionId: 'demo-postleaf-action',
      status: 'DONE',
    });
    s = workspaceReducer(s, {
      type: 'ACTION',
      mode: 'demo',
      actionId: 'demo-postleaf-action',
      status: 'OPENED',
    });
    expect(s.demo.progress['demo-postleaf-action']).toBe('DONE');
  });
  it('resets only the requested workspace and never changes exposure evidence', () => {
    let s = workspaceReducer(initialState(), { type: 'ADD', mode: 'personal', companyId: 'gmail' });
    const score = calculateScore('demo', demo);
    s = workspaceReducer(s, { type: 'RESET_DEMO' });
    expect(s.personal.companyIds).toEqual(['gmail']);
    s = workspaceReducer(s, { type: 'CLEAR' });
    expect(s).toEqual(initialState());
    expect(calculateScore('demo', demo)).toEqual(score);
  });
});
describe('graph rules', () => {
  it('reserves visible horizontal edges and scales sparse maps with rows', () => {
    for (const width of [258, 328, 900])
      for (const count of [1, 2, 3]) {
        const layout = graphLayout(width, count);
        expect(
          layout.subjectX - layout.subjectDiameter / 2 - (layout.side + layout.nodeWidth / 2),
        ).toBeGreaterThanOrEqual(MIN_GRAPH_EDGE);
        expect(layout.height).toBeLessThanOrEqual(340);
        expect(
          graphNodes(catalog.companies.slice(0, count)).every((n) => n.y >= 0 && n.y <= 1),
        ).toBe(true);
      }
    expect(graphLayout(258, 10).height).toBeGreaterThan(graphLayout(258, 3).height);
  });
  it('groups a large map into no more than ten nodes and preserves counts', () => {
    const nodes = graphNodes(demo.companies);
    expect(nodes.length).toBeLessThanOrEqual(10);
    expect(nodes.reduce((n, node) => n + node.count, 0)).toBe(20);
    expect(graphNodes(demo.companies)).toEqual(nodes);
    expect(graphNodes(demo.companies, 'Email')).toHaveLength(3);
    expect(graphNodes(demo.companies, 'All', 'weekend')[0]?.label).toBe(
      'Weekend Railway & Holiday Club',
    );
    expect(graphNodes(demo.companies, 'All', 'no such company')).toHaveLength(0);
  });
  it('generates only user-reported personal relationships', () => {
    const relationships = companyRelationships(catalog.companies, catalog, 'personal');
    expect(relationships).toHaveLength(12);
    expect(
      relationships.every((r) => r.relationship?.kind === 'USER_ADDED' && !r.evidence.isDemo),
    ).toBe(true);
  });
  it('rejects unsupported named recipients, transfers, training, and false scope', () => {
    const f = catalog.facts.find((f) => f.id === 'spotify-advertising')!;
    const r = {
      id: 'policy',
      from: 'spotify',
      to: 'Advertising partners',
      kind: 'POLICY_DECLARED',
      evidenceId: f.evidenceId,
      isDemo: false,
    };
    expect(validateRelationship(r, catalog.evidence, 'personal', catalog.facts)).not.toBeNull();
    for (const change of [
      { to: 'Named broker' },
      { to: 'Service providers' },
      { kind: 'SOLD_TO' },
      { kind: 'TRAINED_ON' },
      { from: 'subject' },
      { evidenceId: 'gmail-sale' },
      { isDemo: true },
    ])
      expect(
        validateRelationship({ ...r, ...change }, catalog.evidence, 'personal', catalog.facts),
      ).toBeNull();
  });
  it('rejects a self-report reused for another company and sample links in personal mode', () => {
    const source = addedEvidence(catalog.companies[0]!);
    expect(
      validateRelationship(
        {
          id: 'x',
          from: 'subject',
          to: 'spotify',
          kind: 'USER_ADDED',
          evidenceId: source.id,
          isDemo: false,
        },
        [source],
        'personal',
      ),
    ).toBeNull();
    expect(
      companyRelationships(demo.companies, demo, 'demo').every(
        (r) => validateRelationship(r.relationship, demo.evidence, 'personal') === null,
      ),
    ).toBe(true);
  });
});
