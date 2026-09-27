import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useMemo,
} from 'react';
import { Platform } from 'react-native';
import { workspaceReducer, initialState, Event } from './domain/workspace';
import {
  browserStorage,
  clearStored,
  persist,
  restore,
  STORAGE_KEY,
  saveFailureMarker,
  savedRecord,
} from './storage/adapter';
import { Workspace } from './domain/models';
import { catalog } from './data/catalog';
import { demo } from './data/demo';
import { adoptSaved, allCompanies, PersonalWorkspaceSchema } from './import/workspace';
import { workspaceActions } from './domain/requests';
import { checkCompanyBreaches } from './domain/breaches';
import { retrievedAt } from './data/breaches';

const removedNotice =
  'Saved data was removed in another tab. This tab now uses session memory; Remember is off.';
const conflictNotice =
  'Another tab changed the saved workspace while you were editing. Your current changes are kept in this tab; saving is paused. In Settings, reload the saved workspace or explicitly save your current workspace. Neither copy was silently overwritten.';
function useWorkspaceState() {
  const [state, rawDispatch] = useReducer(workspaceReducer, undefined, initialState);
  const [ready, setReady] = useState(false);
  const [remember, setRemember] = useState(false);
  const [rememberImports, setRememberImports] = useState(false);
  const [rememberNewSources, setRememberNewSources] = useState(false);
  const canSaveNewSources = useRef(false);
  const [rememberAudits, setRememberAudits] = useState(false);
  const canSaveAudits = useRef(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const storage = useRef(browserStorage());
  const current = useRef(state.personal);
  const currentState = useRef(state);
  useLayoutEffect(() => {
    current.current = state.personal;
    currentState.current = state;
  }, [state]);
  function dispatch(event: Event) {
    // Observe queued user edits before a storage event can arrive in the same React batch.
    const next = workspaceReducer(currentState.current, event);
    currentState.current = next;
    current.current = next.personal;
    rawDispatch(event);
  }
  const canSave = useRef(false);
  const canSaveImports = useRef(false);
  const synced = useRef<string | null>(null);
  const snapshot = (
    workspace: Workspace,
    imports: boolean,
    newSources = canSaveNewSources.current,
    audits = canSaveAudits.current,
  ): string | null => {
    try {
      return JSON.stringify(savedRecord(workspace, imports, newSources, audits));
    } catch {
      saveFailureMarker('set');
      pause(
        'Could not save: the workspace could not be validated for storage. Your current session is intact and saving is paused. Nothing was cleared. Any older saved copy remains; reloading may restore that older copy.',
      );
      return null;
    }
  };
  function setSaving(enabled: boolean, imports = false, newSources = false, audits = false) {
    canSave.current = enabled;
    canSaveImports.current = enabled && imports;
    setRemember(enabled);
    setRememberImports(enabled && imports);
    canSaveNewSources.current = enabled && imports && newSources;
    setRememberNewSources(enabled && imports && newSources);
    canSaveAudits.current = enabled && imports && newSources && audits;
    setRememberAudits(canSaveAudits.current);
  }
  function pause(message: string) {
    setSaving(false);
    setStorageError(message);
  }
  function receive(restored: ReturnType<typeof restore>) {
    if (!restored.workspace) {
      synced.current = null;
      pause(restored.error ?? removedNotice);
      return;
    }
    if (
      restored.rememberImports !== canSaveImports.current ||
      Boolean(restored.newSources) !== canSaveNewSources.current ||
      Boolean(restored.audits) !== canSaveAudits.current
    ) {
      pause(
        'Import-saving consent changed in another tab. Your current workspace remains in this session; saving is paused. Review the saved workspace and storage choices in Settings.',
      );
      return;
    }
    const localSnapshot = snapshot(current.current, canSaveImports.current);
    if (localSnapshot === null) return;
    if (localSnapshot !== synced.current) {
      pause(conflictNotice);
      return;
    }
    const restoredSnapshot = snapshot(
      restored.workspace,
      restored.rememberImports,
      restored.newSources ?? false,
      restored.audits ?? false,
    );
    if (restoredSnapshot === null) return;
    const workspace = adoptSaved(
      current.current,
      restored.workspace,
      canSaveImports.current,
      canSaveNewSources.current,
      canSaveAudits.current,
    );
    if (!PersonalWorkspaceSchema.safeParse(workspace).success) {
      pause(
        'The saved workspace could not be combined with this session. Both copies were kept; saving is paused.',
      );
      return;
    }
    synced.current = restoredSnapshot;
    dispatch({ type: 'ADOPT', workspace });
    setStorageError('Personal workspace updated from another tab.');
  }
  useEffect(() => {
    const restored = restore(storage.current);
    const failedEarlier = saveFailureMarker('read');
    const restoredSnapshot = restored.workspace
      ? snapshot(
          restored.workspace,
          restored.rememberImports,
          restored.newSources ?? false,
          restored.audits ?? false,
        )
      : null;
    if (restored.workspace) {
      synced.current = restoredSnapshot;
      dispatch({ type: 'RESTORE', workspace: restored.workspace });
      setSaving(
        restoredSnapshot !== null && !failedEarlier,
        restored.rememberImports,
        restored.newSources,
        restored.audits,
      );
    }
    if (!restored.workspace || restoredSnapshot !== null)
      setStorageError(
        restored.error ??
          (failedEarlier
            ? restored.workspace
              ? 'An earlier saved copy was restored. Your last changes were not saved. Remember stays off until you enable it again in Settings.'
              : 'Your last changes were not saved. No saved workspace is available; Remember is off.'
            : null),
      );
    setReady(true);
    if (Platform.OS !== 'web') return;
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (event.newValue === null) {
        synced.current = null;
        pause(removedNotice);
        return;
      }
      if (canSave.current) receive(restore(storage.current));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // The event handler uses refs so it observes current consent and workspace, not mount state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready || !remember || !canSave.current) return;
    const latest = restore(storage.current);
    if (
      !latest.workspace ||
      latest.rememberImports !== canSaveImports.current ||
      Boolean(latest.newSources) !== canSaveNewSources.current ||
      Boolean(latest.audits) !== canSaveAudits.current
    ) {
      receive(latest);
      return;
    }
    const latestSnapshot = snapshot(
      latest.workspace,
      latest.rememberImports,
      latest.newSources ?? false,
      latest.audits ?? false,
    );
    if (latestSnapshot === null) return;
    if (latestSnapshot !== synced.current) {
      receive(latest);
      return;
    }
    const next = snapshot(state.personal, canSaveImports.current);
    if (next === null || next === synced.current) return;
    const error = persist(
      storage.current,
      state.personal,
      true,
      canSaveImports.current,
      canSaveNewSources.current,
      canSaveAudits.current,
    );
    if (error) {
      saveFailureMarker('set');
      pause(error);
    } else synced.current = next;
    // Functions consult refs; dependencies are the values that can initiate a save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, remember, rememberImports, rememberNewSources, rememberAudits, state.personal]);
  function removeSavedCopy() {
    setSaving(false);
    const error = clearStored(storage.current);
    setStorageError(error);
    if (!error) {
      synced.current = null;
      saveFailureMarker('clear');
    }
  }
  function saveCurrent(imports: boolean, newSources = false, audits = false) {
    if (Platform.OS !== 'web') {
      setStorageError(
        'Remember on this device is available in the web app. Native currently uses session memory.',
      );
      return;
    }
    const next = snapshot(current.current, imports, newSources, audits);
    if (next === null) return;
    const error = persist(storage.current, current.current, true, imports, newSources, audits);
    setStorageError(error);
    if (error) {
      saveFailureMarker('set');
      setSaving(false);
    } else {
      synced.current = next;
      saveFailureMarker('clear');
      setSaving(true, imports, newSources, audits);
    }
  }
  function toggleRemember() {
    if (remember) removeSavedCopy();
    else saveCurrent(false);
  }
  function toggleRememberImports() {
    if (!remember) return;
    const removing = rememberImports;
    saveCurrent(!rememberImports, !rememberImports, !rememberImports);
    if (removing && !canSave.current) {
      // Revoking consent must not leave the wider saved copy behind on a failed rewrite.
      const removalError = clearStored(storage.current);
      setStorageError(
        removalError ??
          'Saving imported data is off. The saved workspace was removed because it could not be rewritten. Your current session remains.',
      );
      if (!removalError) {
        synced.current = null;
        saveFailureMarker('clear');
      }
    }
  }
  function reloadSaved() {
    const restored = restore(storage.current);
    if (!restored.workspace) {
      pause(restored.error ?? 'No saved workspace is available. Your session has been kept.');
      return;
    }
    const next = snapshot(
      restored.workspace,
      restored.rememberImports,
      restored.newSources ?? false,
      restored.audits ?? false,
    );
    if (next === null) return;
    dispatch({ type: 'ADOPT', workspace: restored.workspace });
    synced.current = next;
    saveFailureMarker('clear');
    setSaving(true, restored.rememberImports, restored.newSources, restored.audits);
    setStorageError(null);
  }
  function clearAll() {
    removeSavedCopy();
    dispatch({ type: 'CLEAR' });
  }
  const mode = state.mode ?? 'personal';
  const data = mode === 'demo' ? demo : catalog;
  const workspace = state[mode];
  const companies = useMemo(() => allCompanies(workspace, data), [workspace, data]);
  const selectedCompanies = useMemo(
    () => companies.filter((c) => workspace.companyIds.includes(c.id)),
    [companies, workspace.companyIds],
  );
  const actions = useMemo(
    () => workspaceActions(selectedCompanies, data),
    [selectedCompanies, data],
  );
  const breachChecks = useMemo(
    () =>
      Object.fromEntries(
        mode === 'demo' ? [] : selectedCompanies.map((c) => [c.id, checkCompanyBreaches(c)!]),
      ),
    [selectedCompanies, mode],
  );
  useEffect(() => {
    if (Object.keys(breachChecks).length) dispatch({ type: 'BREACH_CHECK_RUN', date: retrievedAt });
    // The event is idempotent and records only a comparison actually performed above.
  }, [breachChecks]);
  return {
    state,
    dispatch,
    ready,
    remember,
    rememberImports,
    rememberNewSources,
    rememberAudits,
    renewAuditConsent: () => {
      if (remember && rememberImports && rememberNewSources) saveCurrent(true, true, true);
    },
    renewImportConsent: () => {
      if (remember && rememberImports) saveCurrent(true, true);
    },
    storageError,
    toggleRemember,
    toggleRememberImports,
    removeSavedCopy,
    reloadSaved,
    clearAll,
    mode,
    data,
    workspace,
    companies,
    actions,
    breachChecks,
  };
}
const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceContext.Provider value={useWorkspaceState()}>{children}</WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('Missing workspace provider');
  return context;
}
