import { expect, it } from 'vitest';
import {
  generatedRequests,
  requestId,
  requestMailto,
  RequestActionSchema,
  requestText,
} from '../lib/domain/requests';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { PersonalWorkspaceSchema } from '../lib/import/workspace';
import { MAX_DOMAINS, ImportResult } from '../lib/import/models';
import { savedRecord } from '../lib/storage/adapter';
import { catalog } from '../lib/data/catalog';
import { resultFor } from './import-fixture';

const load = (result = resultFor()) =>
  workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
it('generates placeholder-only access and deletion requests with narrowly constructed mailto links', () => {
  for (const company of catalog.companies) {
    const actions = generatedRequests(company);
    expect(actions).toHaveLength(2);
    for (const action of actions) {
      const text = requestText(action);
      expect(text.body).toContain('[YOUR FULL NAME]');
      expect(text.body).toContain('[THE EMAIL ADDRESS YOU USE WITH THEM]');
      expect(text.body).toContain(
        action.requestKind === 'ACCESS' ? 'GDPR Article 15' : 'GDPR Article 17',
      );
      expect(text.body).toContain('CCPA');
      expect(text.recipient).toBe(`privacy@${company.domain}`);
      const url = new URL(requestMailto(action));
      expect(url.protocol).toBe('mailto:');
      expect(url.searchParams.get('body')).toBe(text.body);
      expect([...url.searchParams.keys()]).toEqual(['subject', 'body']);
      expect(
        RequestActionSchema.safeParse({ ...action, domain: 'acme.example?bcc=other@example.com' })
          .success,
      ).toBe(false);
      expect(
        RequestActionSchema.safeParse({ ...action, fullName: 'private identity' }).success,
      ).toBe(false);
    }
  }
  expect(generatedRequests({ ...catalog.companies[0]!, isDemo: true })).toEqual([]);
});
it('keeps generated progress scoped to selected companies, separate consent and explicit completion', () => {
  let state = load();
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain: 'acme.test',
  });
  const id = state.personal.companyIds[0]!;
  const actionId = requestId(id, 'ACCESS');
  const action = (status: 'NOT_STARTED' | 'OPENED' | 'OPEN_REQUESTED' | 'DONE') => ({
    type: 'ACTION' as const,
    mode: 'personal' as const,
    actionId,
    status,
  });
  expect(workspaceReducer(state, action('OPENED'))).toBe(state);
  state = workspaceReducer(state, action('OPEN_REQUESTED'));
  expect(state.personal.progress[actionId]).toBe('OPEN_REQUESTED');
  expect(savedRecord(state.personal, false).progress).toEqual({});
  expect(savedRecord(state.personal, true).progress[actionId]).toBe('OPEN_REQUESTED');
  state = workspaceReducer(state, action('DONE'));
  expect(workspaceReducer(state, action('OPEN_REQUESTED'))).toBe(state);
  expect(
    PersonalWorkspaceSchema.safeParse({
      ...state.personal,
      progress: { [requestId('not-selected', 'ACCESS')]: 'DONE' },
    }).success,
  ).toBe(false);
  const removed = workspaceReducer(state, { type: 'REMOVE', mode: 'personal', companyId: id });
  expect(removed.personal.progress).toEqual({});
  expect(workspaceReducer(removed, action('DONE'))).toBe(removed);
});
it('persists a manually selected catalog company’s generated progress under ordinary Remember', () => {
  let state = workspaceReducer(initialState(), {
    type: 'ADD',
    mode: 'personal',
    companyId: 'spotify',
  });
  state = workspaceReducer(state, {
    type: 'ACTION',
    mode: 'personal',
    actionId: requestId('spotify', 'DELETE'),
    status: 'DONE',
  });
  expect(savedRecord(state.personal).progress).toEqual({ 'request-delete-spotify': 'DONE' });
});
it('confirms an exact batch atomically and rejects stale, malformed, duplicate or oversized lists', () => {
  const result = resultFor();
  result.candidates.push(resultFor('second.test').candidates[0]!);
  result.summary.candidates = result.summary.messages = 2;
  const state = load(result);
  const event = {
    type: 'IMPORT_CONFIRM_BATCH' as const,
    mode: 'personal' as const,
    candidates: result.candidates,
  };
  const confirmed = workspaceReducer(state, event);
  expect(confirmed.personal.companyIds).toHaveLength(2);
  expect(confirmed.personal.imports?.pending).toEqual([]);
  expect(workspaceReducer(confirmed, event)).toBe(confirmed);
  expect(
    workspaceReducer(state, {
      ...event,
      candidates: [result.candidates[0]!, result.candidates[0]!],
    }),
  ).toBe(state);
  expect(
    workspaceReducer(state, {
      ...event,
      candidates: [{ ...result.candidates[0]!, signal: 'SHIPPING' }],
    }),
  ).toBe(state);
  const changed = workspaceReducer(state, { type: 'IMPORT_FORGET', mode: 'personal' });
  expect(workspaceReducer(changed, event)).toBe(changed);
  const full: ImportResult = {
    candidates: Array.from(
      { length: MAX_DOMAINS },
      (_, i) => resultFor(`c${i}.test`).candidates[0]!,
    ),
    summary: { ...result.summary, messages: MAX_DOMAINS, candidates: MAX_DOMAINS },
  };
  let almostFull = workspaceReducer(load(full), {
    ...event,
    candidates: full.candidates.slice(0, MAX_DOMAINS - 1),
  });
  almostFull = workspaceReducer(almostFull, { type: 'IMPORT_RESULT', mode: 'personal', result });
  expect(workspaceReducer(almostFull, event)).toBe(almostFull);
});
