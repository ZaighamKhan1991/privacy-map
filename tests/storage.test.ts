import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStored,
  persist,
  restore,
  SavedSchema,
  STORAGE_KEY,
  StorageAdapter,
} from '../lib/storage/adapter';
import { Workspace } from '../lib/domain/models';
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
    expect(restore(adapter)).toEqual({ workspace, error: null });
    expect(Object.keys(JSON.parse(store.get(STORAGE_KEY)!))).toEqual([
      'version',
      'remember',
      'companyIds',
      'progress',
    ]);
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
    const base = { version: 1, remember: true, ...workspace };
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
});
