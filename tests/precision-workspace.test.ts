import { afterEach, expect, it, vi } from 'vitest';
import { initialState, workspaceReducer, Event } from '../lib/domain/workspace';
import { PersonalWorkspaceSchema } from '../lib/import/workspace';
import { resultFor } from './import-fixture';
import { catalog } from '../lib/data/catalog';
import { savedRecord } from '../lib/storage/adapter';

afterEach(() => vi.restoreAllMocks());
it.each([false, true])(
  'reconsiders only one rejected domain without adding it, password origin %s',
  (password) => {
    const result = resultFor('cloudacorn.test', password ? 'CREDENTIAL_SAVED' : 'TRANSACTION');
    if (password) {
      const origin = { kind: 'PASSWORD_MANAGER' as const, urlColumn: 'url' as const };
      result.candidates[0]!.origin = origin;
      result.summary.origin = origin;
    }
    let state = workspaceReducer(initialState(), {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result,
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_CONFIRM',
      mode: 'personal',
      domain: 'cloudacorn.test',
    });
    state = workspaceReducer(state, {
      type: 'REMOVE',
      mode: 'personal',
      companyId: state.personal.companyIds[0]!,
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('keep.test'),
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_REJECT',
      mode: 'personal',
      domain: 'keep.test',
    });
    state = workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result });
    expect(state.personal.imports?.pending).toEqual([]);
    expect(state.personal.imports?.rejectedDomains).toEqual(['cloudacorn.test', 'keep.test']);
    const checks = state.personal.checks;
    state = workspaceReducer(state, {
      type: 'IMPORT_RECONSIDER',
      mode: 'personal',
      domain: 'cloudacorn.test',
    });
    expect(state.personal.companyIds).toEqual([]);
    expect(state.personal.imports?.pending).toEqual([]);
    expect(state.personal.imports?.rejectedDomains).toEqual(['keep.test']);
    expect(state.personal.imports?.newSourceRejectedDomains ?? []).toEqual([]);
    expect(state.personal.checks).toEqual(checks);
    expect(savedRecord(state.personal, false).imports).toBeUndefined();
    expect(savedRecord(state.personal, true, true).imports?.rejectedDomains).toEqual(['keep.test']);
    expect(
      workspaceReducer(state, { type: 'IMPORT_RECONSIDER', mode: 'demo', domain: 'keep.test' }),
    ).toBe(state);
    expect(
      workspaceReducer(state, {
        type: 'IMPORT_RECONSIDER',
        mode: 'personal',
        domain: 'unknown.test',
      }),
    ).toBe(state);
    state = workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result });
    expect(state.personal.imports?.pending.map((c) => c.domain)).toEqual(['cloudacorn.test']);
    expect(state.personal.companyIds).toEqual([]);
  },
);

it('rejects invalid adoption and malformed runtime events without losing the valid workspace', () => {
  const state = workspaceReducer(initialState(), {
    type: 'ADD',
    mode: 'personal',
    companyId: 'gmail',
  });
  for (const event of [
    { type: 'ADOPT', workspace: { ...state.personal, unexpected: 'raw data' } },
    { type: 'RESTORE', workspace: { companyIds: ['unknown'], progress: {} } },
    {
      type: 'AUDIT_REPORT',
      report: { kind: 'AD_PROFILE', answer: 'YES', reportedAt: 'not a date' },
    },
    { type: 'BREACH_CHECK_RUN', date: 'not a date' },
    { type: 'MODE', mode: 'unknown' },
    {
      type: 'ACTION',
      mode: 'personal',
      actionId: catalog.actions.find((a) => a.companyId === 'gmail')!.id,
      status: 'bad',
    },
    null,
  ])
    expect(workspaceReducer(state, event as unknown as Event)).toBe(state);
});

it.each(['ADD', 'REMOVE', 'ACTION', 'AUDIT_REPORT', 'BREACH_CHECK_RUN', 'ADOPT'] as const)(
  'validates the complete next personal workspace after %s',
  (type) => {
    const state = workspaceReducer(initialState(), {
      type: 'ADD',
      mode: 'personal',
      companyId: 'gmail',
    });
    const events: Record<typeof type, Event> = {
      ADD: { type: 'ADD', mode: 'personal', companyId: 'spotify' },
      REMOVE: { type: 'REMOVE', mode: 'personal', companyId: 'gmail' },
      ACTION: {
        type: 'ACTION',
        mode: 'personal',
        actionId: catalog.actions.find((a) => a.companyId === 'gmail')!.id,
        status: 'DONE',
      },
      AUDIT_REPORT: {
        type: 'AUDIT_REPORT',
        report: { kind: 'AD_PROFILE', answer: 'YES', reportedAt: '2026-09-20' },
      },
      BREACH_CHECK_RUN: { type: 'BREACH_CHECK_RUN', date: '2026-09-20' },
      ADOPT: { type: 'ADOPT', workspace: { companyIds: ['spotify'], progress: {} } },
    };
    const parse = PersonalWorkspaceSchema.safeParse.bind(PersonalWorkspaceSchema);
    const rejected = vi
      .spyOn(PersonalWorkspaceSchema, 'safeParse')
      .mockImplementation((value) => parse({ ...(value as object), unexpected: true }));
    expect(workspaceReducer(state, events[type])).toBe(state);
    expect(rejected).toHaveBeenCalled();
  },
);
