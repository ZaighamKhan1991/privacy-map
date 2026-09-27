import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useWorkspace } from './workspace-context';
import Panel from '../components/Panel';
import { Body, Button, Small } from '../components/ui';

type ExitState = { pending: number; unsaved: boolean; connected: boolean };
const empty: ExitState = { pending: 0, unsaved: false, connected: false };
const Context = createContext<{
  setImportExit: (state: ExitState) => void;
  requestNavigation: (action: () => void) => void;
}>({ setImportExit: () => {}, requestNavigation: (action) => action() });

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [state, setImportExit] = useState<ExitState>(empty);
  const [open, setOpen] = useState(false);
  const action = useRef<(() => void) | null>(null);
  const { rememberImports, rememberNewSources, state: workspaceState } = useWorkspace();
  const shouldWarn = state.pending > 0 || state.unsaved || state.connected;
  const imports = workspaceState.personal.imports;
  const warnOnReload =
    state.connected ||
    !!imports?.pending.length ||
    !!imports?.importedOnlyIds.some(
      (id) =>
        !rememberImports ||
        (!rememberNewSources && imports.confirmed[id]?.origin?.kind === 'PASSWORD_MANAGER'),
    );
  useEffect(() => {
    if (Platform.OS !== 'web' || !warnOnReload) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [warnOnReload]);
  const close = () => {
    action.current = null;
    setOpen(false);
  };
  return (
    <Context.Provider
      value={{
        setImportExit,
        requestNavigation: (next) => {
          if (!shouldWarn) {
            next();
            return;
          }
          action.current = next;
          setOpen(true);
        },
      }}
    >
      {children}
      {open && (
        <Panel title="Before you leave your import" onClose={close}>
          {!!state.pending && (
            <Body>
              {state.pending} suggestions still need confirmation. They stay here during in-app
              navigation, but a reload or closing this tab loses them. Saving never includes the
              pending queue.
            </Body>
          )}
          {state.unsaved && (
            <Body>
              Your confirmed import companies stay on the map in this session. A reload or closing
              the tab loses them unless you choose to save import details.
            </Body>
          )}
          {state.connected && (
            <Body>
              Leaving Gmail clears its temporary connection. Existing companies stay on your map;
              reconnect only to read more headers.
            </Body>
          )}
          {(!rememberImports || !rememberNewSources) && (
            <>
              <Small>
                Import saving writes confirmed domains, source types, signal classes, counts, read
                dates, rejection decisions, check history, and task status unencrypted on this
                device. It never saves passwords or the pending queue.
              </Small>
              <Button
                label="Review saving options"
                onPress={() => {
                  close();
                  router.push('/settings');
                }}
              />
            </>
          )}
          <Button
            label="Continue for this session"
            onPress={() => {
              const next = action.current;
              close();
              next?.();
            }}
          />
          <Button label="Keep reviewing" variant="primary" onPress={close} />
        </Panel>
      )}
    </Context.Provider>
  );
}
export const useNavigationGuard = () => useContext(Context);
