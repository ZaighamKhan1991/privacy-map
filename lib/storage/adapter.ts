import { z } from 'zod';
import { ActionStatusSchema, Workspace } from '../domain/models';
import { catalog } from '../data/catalog';

export const STORAGE_KEY = 'privacy-map:personal:v1';
export const SAVE_FAILURE_KEY = 'privacy-map:save-failed:v1';
// A per-tab boolean, never company IDs or progress. Best effort if sessionStorage is blocked.
export function saveFailureMarker(operation: 'read' | 'set' | 'clear'): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (operation === 'set') window.sessionStorage.setItem(SAVE_FAILURE_KEY, '1');
    if (operation === 'clear') window.sessionStorage.removeItem(SAVE_FAILURE_KEY);
    return window.sessionStorage.getItem(SAVE_FAILURE_KEY) === '1';
  } catch {
    return false;
  }
}
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export const SavedSchema = z
  .object({
    version: z.literal(1),
    remember: z.literal(true),
    companyIds: z
      .array(z.string())
      .max(catalog.companies.length)
      .refine(
        (ids) =>
          new Set(ids).size === ids.length &&
          ids.every((id) => catalog.companies.some((c) => c.id === id)),
      ),
    progress: z.record(z.string(), ActionStatusSchema),
  })
  .strict()
  .superRefine((value, ctx) => {
    for (const id of Object.keys(value.progress))
      if (!catalog.actions.some((a) => a.id === id && value.companyIds.includes(a.companyId)))
        ctx.addIssue({ code: 'custom', message: 'Unknown or unselected action.' });
  });
export function browserStorage(): StorageAdapter {
  return {
    getItem: (key) => {
      if (typeof window === 'undefined' || !('localStorage' in window)) return null;
      return window.localStorage.getItem(key);
    },
    setItem: (key, value) => {
      if (typeof window === 'undefined' || !('localStorage' in window))
        throw new Error('Persistence is available in the web app only.');
      window.localStorage.setItem(key, value);
    },
    removeItem: (key) => {
      if (typeof window === 'undefined' || !('localStorage' in window)) return;
      window.localStorage.removeItem(key);
    },
  };
}
export function restore(storage: StorageAdapter): {
  workspace: Workspace | null;
  error: string | null;
} {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { workspace: null, error: null };
    const saved = SavedSchema.parse(JSON.parse(raw));
    return { workspace: { companyIds: saved.companyIds, progress: saved.progress }, error: null };
  } catch {
    return {
      workspace: null,
      error:
        'Saved data could not be read. You are using a fresh session. Clear app data in Settings to remove an unreadable copy.',
    };
  }
}
export function persist(
  storage: StorageAdapter,
  workspace: Workspace,
  remember: boolean,
): string | null {
  if (!remember) return null;
  try {
    const saved = SavedSchema.parse({ version: 1, remember: true, ...workspace });
    storage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return null;
  } catch {
    return 'Could not save your changes on this device. Current changes are session-only and will be lost on reload. If an older saved copy exists, it will be restored instead. Use Remove saved copy in Settings to remove it, or enable Remember to retry saving.';
  }
}
export function clearStored(storage: StorageAdapter): string | null {
  try {
    storage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return 'The saved copy could not be removed. Allow browser storage and retry Clear all app data, or remove this site’s data in your browser settings.';
  }
}
