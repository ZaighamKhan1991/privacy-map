// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ImportScreen from '../app/import';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { emptyImport } from '../lib/import/models';
import { resultFor } from './import-fixture';

const context = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('../lib/workspace-context', () => ({ useWorkspace: () => context.value }));
vi.mock('expo-router', () => ({ router: { push: vi.fn() }, useLocalSearchParams: () => ({}) }));
vi.mock('../lib/navigation-context', () => ({
  useNavigationGuard: () => ({ requestNavigation: vi.fn(), setImportExit: setImportExit }),
}));
const setImportExit = vi.fn();
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
afterEach(cleanup);

it('preserves explicit unticks across per-row Add, Reject and partial batch; a same-day read resets defaults', () => {
  const candidates = ['keep', 'add', 'reject', 'batch'].map(
    (name) => resultFor(`${name}.test`).candidates[0]!,
  );
  const result = { candidates, summary: { ...resultFor().summary, candidates: 4, messages: 4 } };
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  const dispatch = vi.fn((event) => {
    state = workspaceReducer(state, event);
  });
  context.value = {
    state,
    mode: 'personal',
    dispatch,
    rememberImports: false,
    rememberNewSources: false,
  };
  const app = render(<ImportScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Select keep.test' }));
  for (const event of [
    { type: 'IMPORT_CONFIRM' as const, mode: 'personal' as const, domain: 'add.test' },
    { type: 'IMPORT_REJECT' as const, mode: 'personal' as const, domain: 'reject.test' },
    {
      type: 'IMPORT_CONFIRM_BATCH' as const,
      mode: 'personal' as const,
      candidates: [candidates[3]!],
    },
  ]) {
    dispatch(event);
    context.value = { ...context.value, state };
    app.rerender(<ImportScreen />);
    expect(
      screen.getByRole('button', { name: 'Select keep.test' }).getAttribute('aria-pressed'),
    ).toBe('false');
  }
  dispatch({ type: 'IMPORT_RESULT', mode: 'personal', result });
  context.value = { ...context.value, state };
  app.rerender(<ImportScreen />);
  expect(
    screen.getByRole('button', { name: 'Select keep.test' }).getAttribute('aria-pressed'),
  ).toBe('true');
});

it('makes an all-other-email queue visible with an enabled select-all path to add it', () => {
  const state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: resultFor('newsletter.test', 'BULK'),
  });
  const dispatch = vi.fn();
  context.value = {
    state,
    mode: 'personal',
    dispatch,
    rememberImports: false,
    rememberNewSources: false,
  };
  render(<ImportScreen />);
  const select = screen.getByRole('button', { name: 'Select all 1 other-email domains' });
  expect(select.getAttribute('aria-disabled')).not.toBe('true');
  fireEvent.click(select);
  const add = screen.getByRole('button', { name: 'Add these 1 companies to my map' });
  expect(add.getAttribute('aria-disabled')).not.toBe('true');
  fireEvent.click(add);
  expect(dispatch).toHaveBeenCalledWith({
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: state.personal.imports!.pending,
  });
  expect(emptyImport().rejectedDomains).toEqual([]);
});

it('preselects strong and medium mail, leaves weak and password origins unticked, and resets for a new queue', () => {
  const pending = [
    resultFor('weak.test', 'BULK').candidates[0]!,
    resultFor('medium.test', 'SIGNUP').candidates[0]!,
    resultFor('strong.test').candidates[0]!,
    {
      ...resultFor('login.test', 'CREDENTIAL_SAVED').candidates[0]!,
      origin: { kind: 'PASSWORD_MANAGER' as const, urlColumn: 'url' as const },
    },
  ];
  context.value = {
    ...context.value,
    state: {
      ...initialState(),
      personal: { companyIds: [], progress: {}, imports: { ...emptyImport(), pending } },
    },
  };
  const app = render(<ImportScreen />);
  for (const [domain, selected] of [
    ['strong.test', true],
    ['medium.test', true],
    ['weak.test', false],
    ['login.test', false],
  ]) {
    expect(
      screen.getByRole('button', { name: `Select ${domain}` }).getAttribute('aria-pressed'),
    ).toBe(String(selected));
  }
  expect(screen.getByText(/From your saved-login file. Not pre-selected/)).toBeTruthy();
  const rows = screen.getAllByRole('button', { name: /^Select .*\.test$/ });
  expect(rows.map((row) => row.textContent)).toEqual([
    'Select strong.test',
    'Select login.test',
    'Select medium.test',
    'Select weak.test',
  ]);
  fireEvent.click(rows[0]!);
  expect(rows[0]!.getAttribute('aria-pressed')).toBe('false');
  context.value = {
    ...context.value,
    state: {
      ...initialState(),
      personal: {
        companyIds: [],
        progress: {},
        imports: { ...emptyImport(), pending: [...pending] },
      },
      importQueueVersion: 1,
    },
  };
  app.rerender(<ImportScreen />);
  expect(
    screen.getByRole('button', { name: 'Select strong.test' }).getAttribute('aria-pressed'),
  ).toBe('true');
});

it('adds only the selected set, leaves unticked domains pending without rejection, and selects across filtered pages', () => {
  const candidates = Array.from(
    { length: 25 },
    (_, i) => resultFor(`sender${i}.test`).candidates[0]!,
  );
  let state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { candidates, summary: { ...resultFor().summary, candidates: 25, messages: 25 } },
  });
  const dispatch = vi.fn((event) => {
    state = workspaceReducer(state, event);
  });
  context.value = { ...context.value, state, dispatch };
  render(<ImportScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Select sender0.test' }));
  fireEvent.click(screen.getByRole('button', { name: 'Select sender1.test' }));
  fireEvent.change(screen.getByLabelText('Filter site domains'), { target: { value: 'sender2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
  expect(screen.getByRole('button', { name: 'Select all 6' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Select all 6' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add these 23 companies to my map' }));
  expect(state.personal.companyIds).toHaveLength(23);
  expect(state.personal.imports?.pending.map((c) => c.domain)).toEqual([
    'sender0.test',
    'sender1.test',
  ]);
  expect(state.personal.imports?.rejectedDomains).toEqual([]);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

it('blocks an over-cap selection with an explanation and dispatches nothing', () => {
  const candidates = Array.from(
    { length: 2000 },
    (_, i) => resultFor(`existing${i}.test`).candidates[0]!,
  );
  let state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { candidates, summary: { ...resultFor().summary, candidates: 2000, messages: 2000 } },
  });
  state = workspaceReducer(state, { type: 'IMPORT_CONFIRM_BATCH', mode: 'personal', candidates });
  state = workspaceReducer(state, {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: resultFor('extra.test'),
  });
  const dispatch = vi.fn();
  context.value = { ...context.value, state, dispatch };
  render(<ImportScreen />);
  const add = screen.getByRole('button', { name: 'Add these 1 companies to my map' });
  expect(add.getAttribute('aria-disabled')).toBe('true');
  expect(screen.getByText(/selection would exceed the 2000-company import limit/)).toBeTruthy();
  fireEvent.click(add);
  expect(dispatch).not.toHaveBeenCalled();
});
