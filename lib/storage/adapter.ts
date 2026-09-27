import { z } from 'zod';
import { Workspace } from '../domain/models';
import { PersonalWorkspaceSchema } from '../import/workspace';
import { emptyImport } from '../import/models';
import { catalog } from '../data/catalog';
import { requestCompany } from '../domain/requests';

export const LEGACY_STORAGE_KEY = 'privacy-map:personal:v1';
export const STORAGE_KEY = 'privacy-map:personal:v2';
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
export const SavedSchema = PersonalWorkspaceSchema.safeExtend({
  version: z.literal(2),
  remember: z.literal(true),
  rememberImports: z.boolean(),
  importConsentVersion: z.union([z.literal(2), z.literal(3)]).optional(),
}).superRefine((value, ctx) => {
  if (value.auditReports !== undefined && value.importConsentVersion !== 3)
    ctx.addIssue({
      code: 'custom',
      message: 'Self-audit reports require the updated explicit saving choice.',
    });
  if (
    (!value.rememberImports && value.importConsentVersion) ||
    (!value.importConsentVersion &&
      (value.checks !== undefined ||
        Object.values(value.imports?.confirmed ?? {}).some(
          (c) => c.origin?.kind === 'PASSWORD_MANAGER',
        ) ||
        value.imports?.newSourceRejectedDomains?.length))
  )
    ctx.addIssue({
      code: 'custom',
      message: 'New import sources and check history require renewed import-saving consent.',
    });
  if (
    !value.rememberImports &&
    (value.imports || value.companyIds.some((id) => !catalog.companies.some((c) => c.id === id)))
  )
    ctx.addIssue({ code: 'custom', message: 'Import data needs separate consent.' });
  if (value.imports && (value.imports.pending.length || value.imports.summary !== null))
    ctx.addIssue({
      code: 'custom',
      message: 'The review queue and parse summary are always session-only.',
    });
});
export function savedRecord(
  workspace: Workspace,
  rememberImports = false,
  newSources = false,
  audits = false,
) {
  PersonalWorkspaceSchema.parse(workspace);
  const imports = workspace.imports ?? emptyImport();
  const privateIds = new Set(
    Object.entries(imports.confirmed)
      .filter(([, c]) => c.origin?.kind === 'PASSWORD_MANAGER' && !newSources)
      .map(([id]) => id),
  );
  const companyIds = rememberImports
    ? workspace.companyIds.filter(
        (id) => !privateIds.has(id) || !imports.importedOnlyIds.includes(id),
      )
    : workspace.companyIds.filter(
        (id) => !imports.importedOnlyIds.includes(id) && catalog.companies.some((c) => c.id === id),
      );
  const progress = Object.fromEntries(
    Object.entries(workspace.progress).filter(
      ([id]) =>
        catalog.actions.some((a) => a.id === id && companyIds.includes(a.companyId)) ||
        !!requestCompany(id, companyIds),
    ),
  );
  return SavedSchema.parse({
    version: 2,
    remember: true,
    rememberImports,
    companyIds,
    progress,
    ...(rememberImports && newSources
      ? {
          importConsentVersion: audits ? 3 : 2,
          ...(workspace.checks ? { checks: workspace.checks } : {}),
          ...(audits && workspace.auditReports ? { auditReports: workspace.auditReports } : {}),
        }
      : {}),
    ...(rememberImports
      ? {
          imports: {
            ...imports,
            confirmed: Object.fromEntries(
              Object.entries(imports.confirmed).filter(([id]) => !privateIds.has(id)),
            ),
            discovered: imports.discovered.filter((c) => !privateIds.has(c.id)),
            importedOnlyIds: imports.importedOnlyIds.filter((id) => !privateIds.has(id)),
            rejectedDomains: imports.rejectedDomains.filter(
              (d) => newSources || !imports.newSourceRejectedDomains?.includes(d),
            ),
            newSourceRejectedDomains: newSources ? imports.newSourceRejectedDomains : undefined,
            pending: [],
            summary: null,
          },
        }
      : {}),
  });
}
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
  rememberImports: boolean;
  newSources?: boolean;
  audits?: boolean;
  error: string | null;
} {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null)
      return {
        workspace: null,
        rememberImports: false,
        error:
          storage.getItem(LEGACY_STORAGE_KEY) !== null
            ? 'A v0.1 saved workspace was found. It was not loaded or migrated because import storage needs new consent. Start a fresh workspace; Remove saved copy deletes the old record.'
            : null,
      };
    const saved = SavedSchema.parse(JSON.parse(raw));
    return {
      workspace: {
        companyIds: saved.companyIds,
        progress: saved.progress,
        ...(saved.imports ? { imports: saved.imports } : {}),
        ...(saved.checks ? { checks: saved.checks } : {}),
        ...(saved.auditReports ? { auditReports: saved.auditReports } : {}),
      },
      rememberImports: saved.rememberImports,
      ...(saved.importConsentVersion ? { newSources: true } : {}),
      ...(saved.importConsentVersion === 3 ? { audits: true } : {}),
      error: null,
    };
  } catch {
    return {
      workspace: null,
      rememberImports: false,
      error:
        'Saved data could not be read. You are using a fresh session. Clear app data in Settings to remove an unreadable copy.',
    };
  }
}
export function persist(
  storage: StorageAdapter,
  workspace: Workspace,
  remember: boolean,
  rememberImports = false,
  newSources = false,
  audits = false,
): string | null {
  if (!remember) return null;
  try {
    const saved = savedRecord(workspace, rememberImports, newSources, audits);
    storage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return null;
  } catch (cause) {
    if (
      typeof cause === 'object' &&
      cause !== null &&
      'name' in cause &&
      cause.name === 'QuotaExceededError'
    )
      return 'Could not save: browser storage is full. Your current changes remain in this session; saving is paused. To save less, enable Remember without import-detail saving, or remove unneeded imported companies first. You can also use Remove saved copy to remove only this app’s stored copy. An older copy may return on reload. Nothing was automatically cleared.';
    return 'Could not save your changes on this device. Current changes are session-only and will be lost on reload. If an older saved copy exists, it will be restored instead. Use Remove saved copy in Settings to remove it, or enable Remember to retry saving.';
  }
}
export function clearStored(storage: StorageAdapter): string | null {
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(LEGACY_STORAGE_KEY);
    return null;
  } catch {
    return 'The saved copy could not be removed. Allow browser storage and retry Clear all app data, or remove this site’s data in your browser settings.';
  }
}
