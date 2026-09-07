import React, { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { workspaceReducer, initialState } from './domain/workspace';
import {
  browserStorage,
  clearStored,
  persist,
  restore,
  STORAGE_KEY,
  saveFailureMarker,
} from './storage/adapter';
import { Workspace } from './domain/models';
import { catalog } from './data/catalog';
import { demo } from './data/demo';

const removedNotice =
  'Saved data was removed in another tab. This tab now uses session memory; Remember is off.';
function useWorkspaceState() {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, initialState);
  const [ready, setReady] = useState(false);
  const [remember, setRemember] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const storage = useRef(browserStorage());
  // Refs revoke writes immediately, including effects queued before a storage event.
  const canSave = useRef(false);
  const synced = useRef<string | null>(null);
  function setSaving(enabled: boolean) {
    canSave.current = enabled;
    setRemember(enabled);
  }
  function adopt(workspace: Workspace) {
    synced.current = JSON.stringify(workspace);
    dispatch({ type: 'ADOPT', workspace });
  }
  useEffect(() => {
    const restored = restore(storage.current);
    const failedEarlier = saveFailureMarker('read');
    if (restored.workspace) {
      synced.current = JSON.stringify(restored.workspace);
      dispatch({ type: 'RESTORE', workspace: restored.workspace });
      setSaving(!failedEarlier);
    }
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
      // Ignore sessionStorage events; synthetic events may omit storageArea.
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      // Honor revocation even if a later write reached disk before this event was delivered.
      if (event.newValue === null) {
        setSaving(false);
        synced.current = null;
        setStorageError(removedNotice);
        return;
      }
      const restored = restore(storage.current);
      if (!restored.workspace) {
        setSaving(false);
        synced.current = null;
        setStorageError(restored.error ?? removedNotice);
      } else if (canSave.current) {
        adopt(restored.workspace);
        setStorageError('Personal workspace updated from another tab.');
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    if (!ready || !remember || !canSave.current) return;
    // Check disk before writing too: deletion can precede delivery of its storage event.
    const latest = restore(storage.current);
    if (!latest.workspace) {
      setSaving(false);
      synced.current = null;
      setStorageError(latest.error ?? removedNotice);
      return;
    }
    if (JSON.stringify(latest.workspace) !== synced.current) {
      adopt(latest.workspace);
      setStorageError('Personal workspace updated from another tab.');
      return;
    }
    if (JSON.stringify(state.personal) === synced.current) return;
    const error = persist(storage.current, state.personal, true);
    if (error) {
      saveFailureMarker('set');
      setStorageError(error);
      setSaving(false);
    } else synced.current = JSON.stringify(state.personal);
  }, [ready, remember, state.personal]);
  function removeSavedCopy() {
    setSaving(false);
    const error = clearStored(storage.current);
    setStorageError(error);
    if (!error) {
      synced.current = null;
      saveFailureMarker('clear');
    }
  }
  function toggleRemember() {
    if (remember) {
      removeSavedCopy();
      return;
    }
    if (Platform.OS !== 'web') {
      setStorageError(
        'Remember on this device is available in the web app. Native currently uses session memory.',
      );
      return;
    }
    const error = persist(storage.current, state.personal, true);
    setStorageError(error);
    if (error) saveFailureMarker('set');
    else {
      synced.current = JSON.stringify(state.personal);
      saveFailureMarker('clear');
    }
    setSaving(!error);
  }
  function clearAll() {
    removeSavedCopy();
    dispatch({ type: 'CLEAR' });
  }
  const mode = state.mode ?? 'personal';
  return {
    state,
    dispatch,
    ready,
    remember,
    storageError,
    toggleRemember,
    removeSavedCopy,
    clearAll,
    mode,
    data: mode === 'demo' ? demo : catalog,
    workspace: state[mode],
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
