import { expect, it } from 'vitest';
import { CandidateSchema, canonicalSignals, SignalSchema } from '../lib/import/models';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { inferHoldings } from '../lib/domain/holdings';
import {
  candidateCompanyId,
  PersonalWorkspaceSchema,
  importedEvidence,
} from '../lib/import/workspace';
import { inferenceSignals } from '../lib/import/inference';
import { savedRecord, SavedSchema, restore, STORAGE_KEY } from '../lib/storage/adapter';
import { mailSummary } from '../lib/presentation/mail-summary';
import { resultFor } from './import-fixture';

it('allows a reviewed refresh at capacity but rejects a mixed over-cap batch atomically', () => {
  const candidates = Array.from({ length: 2000 }, (_, i) => ({
    ...resultFor(`sender${i}.test`, 'SHIPPING').candidates[0]!,
    classifierVersion: 1 as const,
  }));
  let state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { candidates, summary: { ...resultFor().summary, candidates: 2000, messages: 2000 } },
  });
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: state.personal.imports!.pending,
  });
  const fresh = [
    resultFor('sender0.test', 'TRANSACTION').candidates[0]!,
    resultFor('extra.test').candidates[0]!,
  ];
  state = workspaceReducer(state, {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { candidates: fresh, summary: { ...resultFor().summary, candidates: 2, messages: 2 } },
  });
  expect(state.personal.imports!.pending).toHaveLength(2);
  expect(
    workspaceReducer(state, { type: 'IMPORT_CONFIRM_BATCH', mode: 'personal', candidates: fresh }),
  ).toBe(state);
  const refreshed = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: [fresh[0]!],
  });
  expect(refreshed.personal.companyIds).toEqual(state.personal.companyIds);
  expect(refreshed.personal.imports!.confirmed[candidateCompanyId(fresh[0]!)]).toEqual(fresh[0]);
  expect(refreshed.personal.imports!.pending).toEqual([fresh[1]]);
});

it('normalizes a missing classifier version without changing any stored signal or date', () => {
  for (const signal of SignalSchema.exclude(['CREDENTIAL_SAVED']).options) {
    const { classifierVersion: _version, ...old } = resultFor('acme.test', signal).candidates[0]!;
    const normalized = CandidateSchema.parse(old);
    expect(normalized).toEqual({ ...old, classifierVersion: 1 });
    expect(
      inferHoldings(inferenceSignals(normalized)).some((h) =>
        ['BILLING', 'POSTAL_ADDRESS'].includes(h.holding),
      ),
    ).toBe(false);
    expect(inferenceSignals({ ...normalized, classifierVersion: 2 })).toEqual(old.signals);
  }
  const candidate = CandidateSchema.parse({
    ...resultFor().candidates[0],
    classifierVersion: undefined,
    signals: canonicalSignals(['ACCOUNT_RECOVERY', 'SHIPPING', 'TRANSACTION']),
  });
  expect(inferHoldings(inferenceSignals(candidate)).map((h) => h.holding)).toEqual([
    'EMAIL',
    'ACCOUNT',
  ]);
  expect(CandidateSchema.safeParse({ ...candidate, classifierVersion: 3 }).success).toBe(false);
});

function oldWorkspace() {
  const result = resultFor('acme.test', 'SHIPPING');
  result.candidates[0]!.classifierVersion = 1;
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: state.personal.imports!.pending,
  });
  const id = candidateCompanyId(result.candidates[0]!);
  state.personal.imports!.rejectedDomains = ['removed.test', 'password.test'];
  state.personal.imports!.newSourceRejectedDomains = ['password.test'];
  state.personal.progress[`request-access-${id}`] = 'DONE';
  return { state, id };
}
it('restores old records with dates, selected companies, rejections and task progress intact', () => {
  const { state, id } = oldWorkspace();
  const saved = savedRecord(state.personal, true, true, true);
  const old = JSON.parse(JSON.stringify(saved));
  delete old.imports.confirmed[id].classifierVersion;
  const raw = JSON.stringify(old);
  const storage = {
    getItem: (key: string) => (key === STORAGE_KEY ? raw : null),
    setItem: () => {
      throw new Error('read only');
    },
    removeItem: () => {
      throw new Error('read only');
    },
  };
  const restored = restore(storage);
  expect(restored.error).toBeNull();
  expect(restored.workspace).toMatchObject({
    companyIds: state.personal.companyIds,
    progress: state.personal.progress,
    imports: {
      confirmed: state.personal.imports!.confirmed,
      rejectedDomains: state.personal.imports!.rejectedDomains,
      newSourceRejectedDomains: ['password.test'],
    },
  });
  const candidate = restored.workspace!.imports!.confirmed[id]!;
  expect(inferHoldings(inferenceSignals(candidate)).map((h) => h.holding)).toEqual(['EMAIL']);
  expect(
    SavedSchema.parse(savedRecord(restored.workspace!, true, true, true)).imports!.confirmed[id],
  ).toEqual(candidate);
});
it('offers a refresh but only explicit confirmation replaces evidence; keeping the old record changes no decisions', () => {
  const { state, id } = oldWorkspace();
  const fresh = resultFor('acme.test', 'TRANSACTION');
  fresh.candidates[0]!.importedAt = fresh.summary.importedAt = '2026-09-27';
  const read = workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result: fresh });
  expect(read.personal.imports!.pending).toHaveLength(1);
  expect(read.personal.imports!.confirmed).toEqual(state.personal.imports!.confirmed);
  const skipped = workspaceReducer(read, {
    type: 'IMPORT_REJECT',
    mode: 'personal',
    domain: 'acme.test',
  });
  expect(skipped.personal.imports!.pending).toEqual([]);
  expect(skipped.personal.imports!.confirmed).toEqual(state.personal.imports!.confirmed);
  expect(skipped.personal.imports!.rejectedDomains).toEqual(
    state.personal.imports!.rejectedDomains,
  );
  const updated = workspaceReducer(read, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: read.personal.imports!.pending,
  });
  expect(PersonalWorkspaceSchema.safeParse(updated.personal).success).toBe(true);
  expect(updated.personal.companyIds).toEqual(state.personal.companyIds);
  expect(updated.personal.progress).toEqual(state.personal.progress);
  expect(updated.personal.imports!.rejectedDomains).toEqual(
    state.personal.imports!.rejectedDomains,
  );
  expect(updated.personal.imports!.newSourceRejectedDomains).toEqual(['password.test']);
  expect(updated.personal.imports!.confirmed[id]).toEqual(fresh.candidates[0]);
  expect(
    workspaceReducer(updated, {
      type: 'IMPORT_CONFIRM_BATCH',
      mode: 'personal',
      candidates: read.personal.imports!.pending,
    }),
  ).toBe(updated);
});
it('BULK evidence claims only the mail observation for either mail source', () => {
  for (const origin of [
    undefined,
    { kind: 'GMAIL' as const, mailbox: 'INBOX' as const, limit: 100 as const },
  ]) {
    const candidate = { ...resultFor('acme.test', 'BULK').candidates[0]!, origin };
    const evidence = importedEvidence(candidateCompanyId(candidate), candidate);
    expect(evidence.claim).toContain('No supported event pattern was matched.');
    expect(evidence.claim).not.toContain('with a other');
    expect(evidence.claim).toContain(origin ? 'Gmail' : 'export');
  }
});
it('measures retained sender concentration and qualified coverage without counting password rows', () => {
  const rows = [60, 30, 10].map((messageCount, i) => ({
    ...resultFor(`sender${i}.test`, i === 0 ? 'SHIPPING' : 'BULK').candidates[0]!,
    messageCount,
  }));
  expect(mailSummary(rows)).toEqual({
    senders: 3,
    concentrated: 1,
    percent: 60,
    transactional: 1,
    earlier: 0,
  });
  rows[0]!.classifierVersion = 1;
  expect(mailSummary(rows)).toMatchObject({ transactional: 0, earlier: 1 });
  const password = {
    ...resultFor('login.test', 'CREDENTIAL_SAVED').candidates[0]!,
    origin: { kind: 'PASSWORD_MANAGER' as const, urlColumn: 'url' as const },
    messageCount: 1000,
  };
  expect(mailSummary([...rows, password])).toEqual(mailSummary(rows));
  expect(mailSummary([])).toEqual({
    senders: 0,
    concentrated: 0,
    percent: 0,
    transactional: 0,
    earlier: 0,
  });
});
