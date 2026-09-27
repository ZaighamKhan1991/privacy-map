// @vitest-environment jsdom
import React, { useLayoutEffect } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WorkspaceProvider, useWorkspace } from '../lib/workspace-context';
import * as storageAdapter from '../lib/storage/adapter';
import PageErrorBoundary from '../components/PageErrorBoundary';
import StorageNotice from '../components/StorageNotice';
import { STORAGE_KEY } from '../lib/storage/adapter';
import { resultFor } from './import-fixture';
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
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
it.each([false, true])(
  'navigation diagnosis: reload keeps only consented confirmations and never pending suggestions (save imports %s)',
  (saving) => {
    const app = mountProbe();
    act(() => currentWorkspace.toggleRemember());
    if (saving) act(() => currentWorkspace.toggleRememberImports());
    importCompany();
    act(() =>
      currentWorkspace.dispatch({
        type: 'IMPORT_RESULT',
        mode: 'personal',
        result: resultFor('pending.test'),
      }),
    );
    const selected = currentWorkspace.state.personal.companyIds;
    act(() => currentWorkspace.dispatch({ type: 'MODE', mode: 'demo' }));
    act(() => currentWorkspace.dispatch({ type: 'MODE', mode: 'personal' }));
    expect(currentWorkspace.state.personal.companyIds).toEqual(selected);
    expect(currentWorkspace.state.personal.imports?.pending).toHaveLength(1);
    app.unmount();
    mountProbe();
    expect(currentWorkspace.state.personal.companyIds).toHaveLength(saving ? 1 : 0);
    expect(currentWorkspace.state.personal.imports?.pending ?? []).toEqual([]);
    expect(currentWorkspace.state.personal.imports?.summary ?? null).toBeNull();
  },
);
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

const auditReport = {
  kind: 'AD_PROFILE' as const,
  answer: 'YES' as const,
  reportedAt: '2026-09-13',
};
it('keeps audit answers private under old import consent through remote updates, then saves and restores after renewal', () => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 2,
      remember: true,
      rememberImports: true,
      importConsentVersion: 2,
      companyIds: [],
      progress: {},
    }),
  );
  const app = mountProbe();
  act(() => currentWorkspace.dispatch({ type: 'AUDIT_REPORT', report: auditReport }));
  expect(currentWorkspace.rememberAudits).toBe(false);
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('AD_PROFILE');
  const remote = JSON.stringify({
    ...JSON.parse(localStorage.getItem(STORAGE_KEY)!),
    companyIds: ['gmail'],
  });
  act(() => {
    localStorage.setItem(STORAGE_KEY, remote);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: remote }));
  });
  expect(currentWorkspace.workspace.auditReports).toEqual([auditReport]);
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('AD_PROFILE');
  act(() => currentWorkspace.renewAuditConsent());
  expect(currentWorkspace.rememberAudits).toBe(true);
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toMatchObject({
    importConsentVersion: 3,
    auditReports: [auditReport],
  });
  app.unmount();
  mountProbe();
  expect(currentWorkspace.workspace.auditReports).toEqual([auditReport]);
  act(() => currentWorkspace.toggleRememberImports());
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('AD_PROFILE');
  expect(currentWorkspace.workspace.auditReports).toEqual([auditReport]);
});
it('does not adopt broader audit consent from another tab or overwrite its answers', () => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 2,
      remember: true,
      rememberImports: true,
      importConsentVersion: 2,
      companyIds: [],
      progress: {},
    }),
  );
  mountProbe();
  const remote = JSON.stringify({
    ...JSON.parse(localStorage.getItem(STORAGE_KEY)!),
    importConsentVersion: 3,
    auditReports: [auditReport],
  });
  act(() => {
    localStorage.setItem(STORAGE_KEY, remote);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: remote }));
  });
  expect(currentWorkspace.remember).toBe(false);
  expect(currentWorkspace.rememberAudits).toBe(false);
  expect(currentWorkspace.workspace.auditReports).toBeUndefined();
  expect(currentWorkspace.storageError).toContain('consent changed');
  act(() =>
    currentWorkspace.dispatch({ type: 'AUDIT_REPORT', report: { ...auditReport, answer: 'NO' } }),
  );
  expect(localStorage.getItem(STORAGE_KEY)).toBe(remote);
});

it('persists removal decisions only under the existing import-saving choice', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  importCompany();
  const id = currentWorkspace.state.personal.companyIds[0]!;
  act(() => currentWorkspace.dispatch({ type: 'REMOVE', mode: 'personal', companyId: id }));
  expect(currentWorkspace.workspace.imports?.rejectedDomains).toEqual(['acme.test']);
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('acme.test');
  act(() => currentWorkspace.toggleRememberImports());
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).imports.rejectedDomains).toEqual([
    'acme.test',
  ]);
  act(() => currentWorkspace.toggleRememberImports());
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('acme.test');
  expect(currentWorkspace.workspace.imports?.rejectedDomains).toEqual(['acme.test']);
});

it('keeps the provider above the page boundary mounted when the save-effect snapshot throws', () => {
  render(
    <WorkspaceProvider>
      <PageErrorBoundary onOverview={() => {}}>
        <Probe />
        <StorageNotice />
      </PageErrorBoundary>
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText('Remember'));
  importCompany();
  const before = localStorage.getItem(STORAGE_KEY);
  vi.spyOn(storageAdapter, 'savedRecord').mockImplementation(() => {
    throw new Error('Synthetic serializer failure');
  });
  expect(() => fireEvent.click(screen.getByText('Add Spotify'))).not.toThrow();
  expect(screen.queryByText('This page could not be displayed')).toBeNull();
  expect(output().ready).toBe(true);
  expect(output().selected).toContain('spotify');
  expect(currentWorkspace.workspace.imports?.confirmed).toHaveProperty(
    currentWorkspace.state.personal.companyIds[0]!,
  );
  expect(screen.getByRole('alert').textContent).toContain('current session is intact');
  expect(output().remember).toBe(false);
  expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
});
it('survives a real SavedSchema rejection inside the saving effect without replacing the tree or memory', () => {
  render(
    <WorkspaceProvider>
      <PageErrorBoundary onOverview={() => {}}>
        <Probe />
        <StorageNotice />
      </PageErrorBoundary>
    </WorkspaceProvider>,
  );
  fireEvent.click(screen.getByText('Remember'));
  const before = localStorage.getItem(STORAGE_KEY);
  const parse = storageAdapter.SavedSchema.parse.bind(storageAdapter.SavedSchema);
  vi.spyOn(storageAdapter.SavedSchema, 'parse').mockImplementation((input) => {
    // Model a future serializer/schema mismatch; use the real schema to throw a ZodError.
    if ((input as { companyIds?: string[] }).companyIds?.includes('spotify'))
      return parse({ ...(input as object), version: 999 });
    return parse(input);
  });
  expect(() => fireEvent.click(screen.getByText('Add Spotify'))).not.toThrow();
  expect(screen.queryByText('This page could not be displayed')).toBeNull();
  expect(output().selected).toEqual(['spotify']);
  expect(screen.getByRole('alert').textContent).toContain('could not be validated');
  expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
});
it('reports quota exhaustion and preserves the current session and older saved copy', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  const before = localStorage.getItem(STORAGE_KEY);
  const original = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (this === localStorage) throw new DOMException('Synthetic quota', 'QuotaExceededError');
    original.call(this, key, value);
  });
  fireEvent.click(screen.getByText('Add Spotify'));
  expect(output().selected).toEqual(['spotify']);
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('browser storage is full');
  expect(output().storageError).toContain('Remove saved copy');
  expect(output().storageError).not.toContain('retry saving');
  expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
});

it('handles snapshot failure while restoring, enabling saving, and explicitly reloading', () => {
  const saved = JSON.stringify({
    version: 2,
    remember: true,
    rememberImports: false,
    companyIds: ['gmail'],
    progress: {},
  });
  localStorage.setItem(STORAGE_KEY, saved);
  vi.spyOn(storageAdapter, 'savedRecord').mockImplementation(() => {
    throw new Error('Synthetic serialization failure');
  });
  mountProbe();
  expect(output().ready).toBe(true);
  expect(output().selected).toEqual(['gmail']);
  expect(output().remember).toBe(false);
  fireEvent.click(screen.getByText('Add Spotify'));
  fireEvent.click(screen.getByText('Remember'));
  expect(output().remember).toBe(false);
  act(() => currentWorkspace.reloadSaved());
  expect(output().selected).toEqual(['gmail', 'spotify']);
  expect(output().storageError).toContain('current session is intact');
  expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
});

it('keeps both copies when a remote snapshot fails and persists only the reconsidered domain under import consent', () => {
  mountProbe();
  fireEvent.click(screen.getByText('Remember'));
  importCompany();
  act(() => currentWorkspace.toggleRememberImports());
  act(() =>
    currentWorkspace.dispatch({
      type: 'REMOVE',
      mode: 'personal',
      companyId: currentWorkspace.workspace.companyIds[0]!,
    }),
  );
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).imports.rejectedDomains).toEqual([
    'acme.test',
  ]);
  act(() =>
    currentWorkspace.dispatch({ type: 'IMPORT_RECONSIDER', mode: 'personal', domain: 'acme.test' }),
  );
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).imports.rejectedDomains).toEqual([]);
  expect(currentWorkspace.workspace.companyIds).toEqual([]);
  const before = currentWorkspace.workspace;
  const remote = JSON.stringify({
    ...JSON.parse(localStorage.getItem(STORAGE_KEY)!),
    companyIds: ['spotify'],
  });
  vi.spyOn(storageAdapter, 'savedRecord').mockImplementation(() => {
    throw new Error('Synthetic serialization failure');
  });
  act(() => {
    localStorage.setItem(STORAGE_KEY, remote);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: remote }));
  });
  expect(currentWorkspace.workspace).toBe(before);
  expect(output().remember).toBe(false);
  expect(output().storageError).toContain('current session is intact');
  expect(localStorage.getItem(STORAGE_KEY)).toBe(remote);
});
