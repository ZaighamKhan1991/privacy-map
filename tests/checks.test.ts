import { expect, it } from 'vitest';
import { checkRegistry, CheckRunsSchema, workspaceChecks } from '../lib/domain/checks';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { resultFor } from './import-fixture';

it('starts with thirteen named unrun checks and cannot mark user-reported sources as run', () => {
  expect(checkRegistry).toHaveLength(13);
  expect(new Set(checkRegistry.map((c) => c.id)).size).toBe(13);
  expect(workspaceChecks().every((c) => c.state === 'NOT_RUN')).toBe(true);
  for (const id of [
    'POLICY_REVIEW',
    'DSAR_GOOGLE',
    'DSAR_META',
    'DSAR_APPLE',
    'AD_PROFILE',
    'OFF_PLATFORM_ACTIVITY',
    'OAUTH_GRANTS',
    'BROKER_SEARCH',
  ])
    expect(CheckRunsSchema.safeParse([{ id, state: 'RUN', runAt: '2026-09-13' }]).success).toBe(
      false,
    );
});

it('records only validated successful imports and performed comparisons, keeping demo separate', () => {
  let state = initialState();
  state = workspaceReducer(state, { type: 'BREACH_CHECK_RUN', date: '2026-09-09' });
  expect(state.personal.checks).toBeUndefined();
  state = workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result: resultFor() });
  expect(
    workspaceChecks(state.personal.checks)
      .filter((c) => c.state === 'RUN')
      .map((c) => c.id),
  ).toEqual(['FILE_IMPORT']);
  const origin = { kind: 'GMAIL' as const, mailbox: 'INBOX' as const, limit: 100 as const };
  const gmail = resultFor('other.test');
  const result = {
    candidates: gmail.candidates.map((c) => ({ ...c, origin })),
    summary: { ...gmail.summary, origin, bytes: 0, limited: true },
  };
  state = workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result });
  expect(workspaceChecks(state.personal.checks).filter((c) => c.state === 'RUN')).toHaveLength(2);
  const before = state;
  state = workspaceReducer(state, {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { ...result, summary: { ...result.summary, candidates: 99 } },
  });
  expect(state).toBe(before);
  state = workspaceReducer(state, { type: 'MODE', mode: 'demo' });
  const demo = state;
  expect(workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result })).toBe(demo);
  expect(state.demo.checks).toBeUndefined();
});
