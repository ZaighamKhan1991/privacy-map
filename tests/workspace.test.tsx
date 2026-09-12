// @vitest-environment jsdom
import React, { useLayoutEffect } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WorkspaceProvider, useWorkspace } from '../lib/workspace-context';
import { STORAGE_KEY } from '../lib/storage/adapter';
import { resultFor } from './import-fixture';
let currentWorkspace: ReturnType<typeof useWorkspace>;
function Probe() {
  const workspace = useWorkspace();
  useLayoutEffect(() => {
    currentWorkspace = workspace;
  }, [workspace]);
  const {
    ready,
    mode,
    state,
    dispatch,
    remember,
    storageError,
    toggleRemember,
    clearAll,
    rememberImports,
  } = workspace;
  return (
    <div>
      <output>
        {JSON.stringify({
          ready,
          mode,
          selected: state.personal.companyIds,
          demoProgress: state.demo.progress,
          personalProgress: state.personal.progress,
          remember,
          rememberImports,
          storageError,
        })}
      </output>
      <button onClick={() => dispatch({ type: 'ADD', mode: 'personal', companyId: 'gmail' })}>
        Add
      </button>
      <button onClick={() => dispatch({ type: 'ADD', mode: 'personal', companyId: 'spotify' })}>
        Add Spotify
      </button>
      <button onClick={() => dispatch({ type: 'MODE', mode: 'demo' })}>Demo</button>
      <button
        onClick={() =>
          dispatch({
            type: 'ACTION',
            mode: 'demo',
            actionId: 'demo-postleaf-action',
            status: 'DONE',
          })
        }
      >
        Sample done
      </button>
      <button onClick={toggleRemember}>Remember</button>
      <button onClick={clearAll}>Clear</button>
    </div>
  );
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});
it('keeps real provider state separated through switching, persistence, remount, and clearing', async () => {
  const app = render(
    <WorkspaceProvider>
      <Probe />
    </WorkspaceProvider>,
  );
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('"ready":true'));
  fireEvent.click(screen.getByText('Add'));
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  fireEvent.click(screen.getByText('Demo'));
  fireEvent.click(screen.getByText('Sample done'));
  expect(screen.getByRole('status').textContent).toContain('"personalProgress":{}');
  fireEvent.click(screen.getByText('Remember'));
  await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toContain('gmail'));
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('demo-postleaf');
  app.unmount();
  render(
    <WorkspaceProvider>
      <Probe />
    </WorkspaceProvider>,
  );
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toContain('"mode":"personal"'),
  );
  expect(screen.getByRole('status').textContent).toContain('"demoProgress":{}');
  fireEvent.click(screen.getByText('Clear'));
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  expect(screen.getByRole('status').textContent).toContain('"selected":[]');
});

function mountProbe() {
  return render(
    <WorkspaceProvider>
      <Probe />
    </WorkspaceProvider>,
  );
}
function output() {
  return JSON.parse(screen.getByRole('status').textContent!);
}
function saveFromAnotherTab(companyIds: string[]) {
  act(() => {
    const record = JSON.stringify({
      version: 2,
      remember: true,
      rememberImports: false,
      companyIds,
      progress: {},
    });
    localStorage.setItem(STORAGE_KEY, record);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: record }));
  });
}
it('revokes saving after deletion in another tab and does not recreate the record', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Add'));
  fireEvent.click(screen.getByText('Remember'));
  act(() => {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: null }));
  });
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('another tab');
  fireEvent.click(screen.getByText('Add Spotify'));
  expect(output().selected).toEqual(['gmail', 'spotify']);
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  // A later write cannot silently re-enable this tab's consent.
  saveFromAnotherTab(['outlook']);
  expect(output().remember).toBe(false);
  expect(output().selected).toEqual(['gmail', 'spotify']);
});
it('adopts another saved tab’s changes without switching mode or echoing a write', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  fireEvent.click(screen.getByText('Demo'));
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  saveFromAnotherTab(['spotify']);
  expect(output().mode).toBe('demo');
  expect(output().selected).toEqual(['spotify']);
  expect(writes).toHaveBeenCalledTimes(1); // The external write only.
});
it('checks storage before a pending write, even before deletion events arrive', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  localStorage.removeItem(STORAGE_KEY);
  fireEvent.click(screen.getByText('Add'));
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  expect(output().remember).toBe(false);
});
it('surfaces a transient failed save after reload and requires an explicit retry', () => {
  const app = mountProbe();
  fireEvent.click(screen.getByText('Add'));
  fireEvent.click(screen.getByText('Remember'));
  const original = Storage.prototype.setItem;
  const writes = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    key,
    value,
  ) {
    if (this === localStorage) throw new Error('Quota exceeded');
    original.call(this, key, value);
  });
  fireEvent.click(screen.getByText('Add Spotify'));
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('lost on reload');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).companyIds).toEqual(['gmail']);
  app.unmount();
  writes.mockRestore();
  mountProbe();
  expect(output().selected).toEqual(['gmail']);
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('earlier saved copy was restored');
  fireEvent.click(screen.getByText('Add Spotify'));
  fireEvent.click(screen.getByText('Remember'));
  expect(output().remember).toBe(true);
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).companyIds).toEqual(['gmail', 'spotify']);
});

it('handles browser-wide storage clearing and ignores unrelated storage keys', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  act(() =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated', newValue: null })),
  );
  expect(output().remember).toBe(true);
  act(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
  });
  expect(output().remember).toBe(false);
  fireEvent.click(screen.getByText('Add'));
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
});

it('honors delayed deletion events even when another record has since appeared', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  const newerRecord = JSON.stringify({
    version: 2,
    remember: true,
    rememberImports: false,
    companyIds: ['outlook'],
    progress: {},
  });
  act(() => {
    localStorage.setItem(STORAGE_KEY, newerRecord);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: null }));
  });
  expect(output().remember).toBe(false);
  fireEvent.click(screen.getByText('Add'));
  expect(localStorage.getItem(STORAGE_KEY)).toBe(newerRecord);
});

it('keeps a queued local edit and the saved remote copy separate during a same-batch conflict', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  act(() => {
    currentWorkspace.dispatch({ type: 'ADD', mode: 'personal', companyId: 'gmail' });
    saveFromAnotherTab(['spotify']);
  });
  expect(output().selected).toEqual(['gmail']);
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('Neither copy was silently overwritten');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).companyIds).toEqual(['spotify']);
  act(() => currentWorkspace.reloadSaved());
  expect(output().selected).toEqual(['spotify']);
  expect(output().remember).toBe(true);
});

function importCompany(domain = 'acme.test') {
  act(() => {
    currentWorkspace.dispatch({
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor(domain),
    });
    currentWorkspace.dispatch({ type: 'IMPORT_CONFIRM', mode: 'personal', domain });
  });
}
it('keeps imports private through ordinary cross-tab updates, then saves only on separate consent', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  importCompany();
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('acme.test');
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  saveFromAnotherTab(['spotify']);
  expect(currentWorkspace.state.personal.companyIds).toHaveLength(2);
  expect(currentWorkspace.state.personal.imports?.discovered[0]?.domain).toBe('acme.test');
  expect(writes).toHaveBeenCalledTimes(1);
  act(() => currentWorkspace.toggleRememberImports());
  expect(output().rememberImports).toBe(true);
  expect(localStorage.getItem(STORAGE_KEY)).toContain('acme.test');
  const before = localStorage.getItem(STORAGE_KEY);
  act(() =>
    currentWorkspace.dispatch({
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('pending.test'),
    }),
  );
  expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
  // A remote consent change must not renew this tab's wider consent or discard its queue.
  saveFromAnotherTab(['spotify']);
  expect(output().remember).toBe(false);
  expect(output().rememberImports).toBe(false);
  expect(output().storageError).toContain('consent changed');
  expect(currentWorkspace.state.personal.imports?.pending[0]?.domain).toBe('pending.test');
});

it('removes an older wider copy if revoking import consent cannot rewrite it', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  importCompany();
  act(() => currentWorkspace.toggleRememberImports());
  const original = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (this === localStorage) throw new Error('Quota');
    original.call(this, key, value);
  });
  act(() => currentWorkspace.toggleRememberImports());
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  expect(output().rememberImports).toBe(false);
  expect(output().storageError).toContain('could not be rewritten');
  expect(currentWorkspace.state.personal.companyIds).toHaveLength(1);
});
