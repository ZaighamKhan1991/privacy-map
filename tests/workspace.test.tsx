// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WorkspaceProvider, useWorkspace } from '../lib/workspace-context';
import { STORAGE_KEY } from '../lib/storage/adapter';
function Probe() {
  const { ready, mode, state, dispatch, remember, storageError, toggleRemember, clearAll } =
    useWorkspace();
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
    const record = JSON.stringify({ version: 1, remember: true, companyIds, progress: {} });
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
    version: 1,
    remember: true,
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
