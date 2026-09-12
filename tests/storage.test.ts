import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStored,
  persist,
  restore,
  SavedSchema,
  STORAGE_KEY,
  StorageAdapter,
  LEGACY_STORAGE_KEY,
  savedRecord,
} from '../lib/storage/adapter';
import { Workspace } from '../lib/domain/models';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { resultFor } from './import-fixture';
describe('persistence adapter', () => {
  let store: Map<string, string>;
  let adapter: StorageAdapter;
  const workspace: Workspace = {
    companyIds: ['gmail', 'proton'],
    progress: { 'gmail-controls': 'OPENED' },
  };
  beforeEach(() => {
    store = new Map();
    adapter = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => {
        store.set(k, v);
      },
      removeItem: (k) => {
        store.delete(k);
      },
    };
  });
  it('writes nothing before opt-in', () => {
    expect(persist(adapter, workspace, false)).toBeNull();
    expect(store.size).toBe(0);
  });
  it('restores only company IDs and action progress after opt-in', () => {
    expect(persist(adapter, workspace, true)).toBeNull();
    expect(restore(adapter)).toEqual({ workspace, rememberImports: false, error: null });
    expect(JSON.parse(store.get(STORAGE_KEY)!)).toEqual({
      version: 2,
      remember: true,
      rememberImports: false,
      ...workspace,
    });
  });
  it.each([
    '{broken',
    '{"version":99}',
    '{"version":1,"remember":true,"companyIds":["demo-postleaf"],"progress":{}}',
  ])('handles corrupt and obsolete storage: %s', (raw) => {
    store.set(STORAGE_KEY, raw);
    expect(restore(adapter).workspace).toBeNull();
    expect(restore(adapter).error).toMatch(/could not be read/);
  });
  it('rejects duplicate IDs, unselected actions, and unknown fields', () => {
    const base = { version: 2, remember: true, rememberImports: false, ...workspace };
    for (const patch of [
      { companyIds: ['gmail', 'gmail'] },
      { progress: { 'spotify-controls': 'DONE' } },
      { email: 'person@example.com' },
      { progress: { 'gmail-controls': 'VERIFIED' } },
    ])
      expect(SavedSchema.safeParse({ ...base, ...patch }).success).toBe(false);
  });
  it('reports unavailable read, write, and clear storage honestly', () => {
    const fail = () => {
      throw new Error('Denied');
    };
    const bad = { getItem: fail, setItem: fail, removeItem: fail };
    expect(restore(bad).error).toBeTruthy();
    expect(persist(bad, workspace, true)).toMatch(/Could not save/);
    expect(clearStored(bad)).toMatch(/could not be removed/);
  });
  it('clears only app-owned data', () => {
    store.set('unrelated', 'keep');
    persist(adapter, workspace, true);
    expect(clearStored(adapter)).toBeNull();
    expect(restore(adapter).workspace).toBeNull();
    expect(store.get('unrelated')).toBe('keep');
  });
  it('rejects v1 without migration and removes both versions only when requested', () => {
    store.set(LEGACY_STORAGE_KEY, JSON.stringify({ version: 1, remember: true, ...workspace }));
    expect(restore(adapter)).toMatchObject({ workspace: null, rememberImports: false });
    expect(restore(adapter).error).toContain('not loaded or migrated');
    expect(store.has(STORAGE_KEY)).toBe(false);
    expect(store.has(LEGACY_STORAGE_KEY)).toBe(true);
    persist(adapter, workspace, true);
    clearStored(adapter);
    expect(store.size).toBe(0);
  });
  it('saves import-only catalog selections and discoveries only with the second consent', () => {
    let state = initialState();
    for (const domain of ['spotify.com', 'acme.test']) {
      state = workspaceReducer(state, {
        type: 'IMPORT_RESULT',
        mode: 'personal',
        result: resultFor(domain),
      });
      state = workspaceReducer(state, { type: 'IMPORT_CONFIRM', mode: 'personal', domain });
    }
    state = workspaceReducer(state, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('rejected.test'),
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_REJECT',
      mode: 'personal',
      domain: 'rejected.test',
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('pending.test'),
    });
    persist(adapter, state.personal, true);
    expect(savedRecord(state.personal)).toEqual({
      version: 2,
      remember: true,
      rememberImports: false,
      companyIds: [],
      progress: {},
    });
    persist(adapter, state.personal, true, true);
    const restored = restore(adapter);
    expect(restored.rememberImports).toBe(true);
    expect(restored.workspace?.companyIds).toEqual(state.personal.companyIds);
    expect(restored.workspace?.imports).toMatchObject({
      pending: [],
      summary: null,
      rejectedDomains: ['rejected.test'],
    });
    expect(store.get(STORAGE_KEY)).not.toContain('pending.test');
    expect(restored.workspace?.imports?.confirmed).toEqual(state.personal.imports?.confirmed);
    // Revocation rewrites the smaller record; it does not merely hide imported UI.
    persist(adapter, state.personal, true, false);
    expect(restore(adapter).workspace).toEqual({ companyIds: [], progress: {} });
  });
  it('keeps a pre-existing manual selection but strips its attached import metadata', () => {
    let state = workspaceReducer(initialState(), {
      type: 'ADD',
      mode: 'personal',
      companyId: 'spotify',
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('spotify.com'),
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_CONFIRM',
      mode: 'personal',
      domain: 'spotify.com',
    });
    expect(savedRecord(state.personal)).toEqual({
      version: 2,
      remember: true,
      rememberImports: false,
      companyIds: ['spotify'],
      progress: {},
    });
    const wider = savedRecord(state.personal, true);
    for (const patch of [
      { rememberImports: false },
      { imports: { ...wider.imports, pending: resultFor().candidates } },
      {
        imports: { ...wider.imports, confirmed: { gmail: resultFor('spotify.com').candidates[0] } },
      },
      { imports: { ...wider.imports, subject: 'private' } },
    ])
      expect(SavedSchema.safeParse({ ...wider, ...patch }).success).toBe(false);
  });
});
