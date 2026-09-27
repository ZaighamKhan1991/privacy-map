// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Platform } from 'react-native';
import CompanyDetail from '../app/company/[id]';
import MapScreen from '../app/map';
import Welcome from '../app/index';
import FootprintSummary from '../components/FootprintSummary';
import { initialState, workspaceReducer, AppState } from '../lib/domain/workspace';
import { companyRelationships } from '../lib/domain/graph';
import { allCompanies, candidateCompanyId, PersonalWorkspaceSchema } from '../lib/import/workspace';
import { catalog } from '../lib/data/catalog';
import { ImportResult, Signal } from '../lib/import/models';
import { resultFor } from './import-fixture';
import { Evidence } from '../lib/domain/models';

const context = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
  params: {} as Record<string, string>,
}));
vi.mock('../lib/workspace-context', () => ({ useWorkspace: () => context.value }));
vi.mock('expo-router', () => ({
  router: { push: vi.fn(), replace: vi.fn() },
  useLocalSearchParams: () => context.params,
}));
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
vi.mock('../components/Graph', () => ({ default: () => null }));
vi.mock('../components/EvidencePanel', () => ({
  default: ({ evidence }: { evidence: Evidence }) => (
    <div data-testid="evidence-record">{evidence.id}</div>
  ),
}));
vi.mock('../components/DataTable', () => import('../components/DataTable.web'));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  context.params = {};
});
function showState(state: AppState) {
  context.value = {
    state,
    workspace: state.personal,
    mode: 'personal',
    companies: allCompanies(state.personal, catalog),
    data: catalog,
    actions: [],
    breachChecks: {},
    dispatch: vi.fn(),
    remember: false,
  };
}
function read(candidates: ImportResult['candidates']) {
  return workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: {
      candidates,
      summary: {
        ...resultFor().summary,
        candidates: candidates.length,
        messages: candidates.length,
      },
    },
  });
}

it('only affirmed import IDs produce Added by you evidence in graph relationships and company details', () => {
  const candidates = [
    resultFor('affirmed.test').candidates[0]!,
    resultFor('pending.test').candidates[0]!,
  ];
  const pending = read(candidates);
  const affirmed = workspaceReducer(pending, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: [candidates[0]!],
  });
  const removed = workspaceReducer(affirmed, {
    type: 'REMOVE',
    mode: 'personal',
    companyId: candidateCompanyId(candidates[0]!),
  });
  for (const state of [pending, affirmed, removed]) {
    expect(PersonalWorkspaceSchema.safeParse(state.personal).success).toBe(true);
    const companies = allCompanies(state.personal, catalog).filter((c) =>
      state.personal.companyIds.includes(c.id),
    );
    // Call site 1: lib/domain/graph.ts -> companyRelationships (used by the map).
    const sources = companyRelationships(companies, catalog, 'personal').map((r) => r.evidence);
    for (const source of sources) {
      const id = source.id.slice('added-'.length);
      expect(state.personal.imports!.importedOnlyIds).toContain(id);
      expect(state.personal.imports!.confirmed[id]).toBeDefined();
    }
    expect(sources).toHaveLength(state === affirmed ? 1 : 0);
    // Call site 2: app/company/[id].tsx builds its own relationship evidence.
    for (const candidate of candidates) {
      showState(state);
      context.params = { id: candidateCompanyId(candidate) };
      const app = render(<CompanyDetail />);
      const button = screen.queryByRole('button', { name: 'View relationship evidence' });
      if (state.personal.imports!.confirmed[context.params.id!]) {
        expect(button).toBeTruthy();
        fireEvent.click(button!);
        expect(screen.getByTestId('evidence-record').textContent).toBe(
          `added-${context.params.id}`,
        );
      } else {
        expect(button).toBeNull();
        expect(screen.queryByTestId('evidence-record')).toBeNull();
      }
      app.unmount();
    }
  }
  // The state boundary rejects an imported-only member whose affirmation is absent.
  expect(
    PersonalWorkspaceSchema.safeParse({
      ...affirmed.personal,
      imports: { ...affirmed.personal.imports, confirmed: {} },
    }).success,
  ).toBe(false);
});

it.each([0, 1, 3])(
  'summarizes %i companies in each holding class with correct plurals',
  (count) => {
    const candidates = (
      ['SHIPPING', 'TRANSACTION', 'ACCOUNT_RECOVERY', 'BULK'] as Signal[]
    ).flatMap((signal, tier) =>
      Array.from(
        { length: count },
        (_, i) => resultFor(`tier${tier}-${i}.test`, signal).candidates[0]!,
      ),
    );
    const state = workspaceReducer(read(candidates), {
      type: 'IMPORT_CONFIRM_BATCH',
      mode: 'personal',
      candidates,
    });
    showState(state);
    render(<FootprintSummary wide />);
    const noun = count === 1 ? 'company' : 'companies';
    expect(
      screen.getByText(
        `What your records suggest: ${['a postal address', 'billing details', 'account details', 'an email address only'].map((label) => `${count} ${noun} may hold ${label}`).join(' · ')}.`,
      ),
    ).toBeTruthy();
    if (count)
      expect(
        screen.getByRole('table', {
          name: 'Inference from your mail — not company statements, and not verified.',
        }),
      ).toBeTruthy();
  },
);

it('summarizes a saved login as account details without inventing an email holding', () => {
  const candidate = {
    ...resultFor('login.test', 'CREDENTIAL_SAVED').candidates[0]!,
    origin: { kind: 'PASSWORD_MANAGER' as const, urlColumn: 'url' as const },
  };
  const state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: {
      candidates: [candidate],
      summary: { ...resultFor().summary, origin: candidate.origin },
    },
  });
  showState(
    workspaceReducer(state, {
      type: 'IMPORT_CONFIRM_BATCH',
      mode: 'personal',
      candidates: [candidate],
    }),
  );
  render(<FootprintSummary wide={false} />);
  expect(screen.getByText(/What your records suggest:/).textContent).toContain(
    '1 company may hold account details · 0 companies may hold an email address only',
  );
  expect(screen.getByRole('table', { name: /Inference from your imported records/ })).toBeTruthy();
});

it.each(['ios', 'android'] as const)(
  'keeps the reviewed picker as the primary usable path on %s',
  (platform) => {
    const previous = Platform.OS;
    Platform.OS = platform;
    showState(initialState());
    for (const element of [<MapScreen key="map" />, <Welcome key="welcome" />]) {
      const app = render(element);
      expect(screen.queryByRole('button', { name: 'Import mail export' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Add a reviewed company' })).toBeTruthy();
      expect(screen.getByText('Mail import is available in the web app.')).toBeTruthy();
      app.unmount();
    }
    Platform.OS = previous;
  },
);
