// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import HoldingsCard from '../components/HoldingsCard';
import BreachCard from '../components/BreachCard';
import { INFERENCE_CAPTION } from '../components/HoldingsTable';
import { BREACH_DISCLAIMER, checkCompanyBreaches } from '../lib/domain/breaches';
import { canonicalSignals, SignalSchema } from '../lib/import/models';
import { catalog } from '../lib/data/catalog';
import { resultFor } from './import-fixture';

vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
vi.mock('../components/DataTable', () => import('../components/DataTable.web'));
vi.mock('expo-router', () => ({ router: { push: vi.fn() } }));
afterEach(cleanup);
it('renders one named inference-table caption with independent confidence and basis on every row', () => {
  render(
    <HoldingsCard
      candidate={{
        ...resultFor().candidates[0]!,
        signals: canonicalSignals([...SignalSchema.exclude(['CREDENTIAL_SAVED']).options]),
      }}
    />,
  );
  const blocks = screen.getAllByTestId('holding-inference');
  expect(blocks).toHaveLength(4);
  const table = screen.getByRole('table', { name: INFERENCE_CAPTION });
  expect(table.querySelectorAll('caption')).toHaveLength(1);
  expect(screen.getAllByText(INFERENCE_CAPTION)).toHaveLength(1);
  for (const block of blocks) {
    expect(block.textContent).toMatch(/Likely holds|May hold/);
    expect(within(block).getByText('Likely', { exact: true })).toBeTruthy();
    expect(block.lastElementChild?.textContent).toMatch(/sent|mail|Companies/);
    expect(block.firstElementChild?.getAttribute('scope')).toBe('row');
  }
  expect(screen.getByText(/Observation: acme.test/)).toBeTruthy();
});
it('keeps the personal-inclusion disclaimer per breach report and attribution once per table', () => {
  const record = {
    name: 'Acme',
    title: 'Acme',
    domain: 'acme.example',
    breachDate: '2020-01-02',
    dataClasses: ['Email addresses'],
    isVerified: true,
  };
  const check = checkCompanyBreaches(
    { ...catalog.companies[0]!, domain: record.domain },
    {
      retrievedAt: '2026-09-09',
      breaches: [record, { ...record, name: 'Acme2', isVerified: false }],
    },
  )!;
  render(<BreachCard check={check} />);
  for (const block of screen.getAllByTestId('breach-card')) {
    expect(within(block).getByText(BREACH_DISCLAIMER)).toBeTruthy();
  }
  expect(screen.getAllByText(/list retrieved 2026-09-09/)).toHaveLength(1);
  expect(screen.getAllByText(/Newer breaches are not included/)).toHaveLength(1);
  expect(screen.getByTestId('breach-table').querySelectorAll('caption')).toHaveLength(1);
  expect(screen.getByText(/HIBP marks this report unverified/)).toBeTruthy();
});
