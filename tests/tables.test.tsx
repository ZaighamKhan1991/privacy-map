// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import HoldingsCard from '../components/HoldingsCard';
import FootprintSummary from '../components/FootprintSummary';
import { INFERENCE_CAPTION } from '../lib/presentation/holdings';
import { catalog } from '../lib/data/catalog';
import { resultFor } from './import-fixture';
import { canonicalSignals } from '../lib/import/models';

const dimensions = vi.hoisted(() => ({ width: 1440 }));
vi.mock('react-native', async (original) => ({
  ...(await original<object>()),
  useWindowDimensions: () => ({ width: dimensions.width, height: 1000, scale: 1, fontScale: 1 }),
}));
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
vi.mock('expo-router', () => ({ router: { push: vi.fn() } }));
vi.mock('../components/DataTable', () => import('../components/DataTable.web'));
vi.mock('../lib/workspace-context', () => ({
  useWorkspace: () => ({
    companies: ['account', 'policy'].map((id) => ({ ...catalog.companies[0]!, id })),
    data: catalog,
    breachChecks: {},
    workspace: {
      companyIds: ['account', 'policy'],
      imports: {
        confirmed: {
          recovery: resultFor('account.example', 'ACCOUNT_RECOVERY').candidates[0],
          policy: resultFor('policy.example', 'POLICY_NOTICE').candidates[0],
        },
      },
    },
  }),
}));
afterEach(() => {
  cleanup();
  dimensions.width = 1440;
});

it.each([1440, 720, 719, 320])(
  'keeps table semantics, visible caption, confidence words, and qualified verbs at %ipx',
  (width) => {
    dimensions.width = width;
    render(<HoldingsCard candidate={resultFor('company.example', 'SIGNUP').candidates[0]!} />);
    const table = screen.getByRole('table', { name: INFERENCE_CAPTION });
    expect(table.tagName).toBe('TABLE');
    expect(table.querySelectorAll('caption')).toHaveLength(1);
    expect(table.querySelector('caption')?.closest('details,[hidden]')).toBeNull();
    expect(table.querySelector('caption')?.getAttribute('style')).toContain('caption-side: top');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(width < 720 ? 2 : 3);
    for (const row of table.querySelectorAll('tbody tr')) {
      expect(row.firstElementChild?.tagName).toBe('TH');
      expect(row.firstElementChild?.getAttribute('scope')).toBe('row');
      expect(row.firstElementChild?.textContent).toMatch(/^(Likely holds|May hold):/);
      expect(row.textContent?.replace(/Likely holds/g, '').replace(/May hold/g, '')).not.toMatch(
        /\b(has|holds|stores|collected)\b/i,
      );
      expect(within(row as HTMLElement).getByText(/^(Likely|Possible)$/)).toBeTruthy();
    }
    expect(within(table).getByText('Possible', { exact: true })).toBeTruthy();
  },
);

it('combines mixed account confidence counts into one overview row without dropping either', () => {
  render(<FootprintSummary wide />);
  const table = screen.getByRole('table', { name: INFERENCE_CAPTION });
  expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
  const account = within(table).getByRole('rowheader', {
    name: 'May hold: account details',
  }).parentElement!;
  expect(account.textContent).toContain('1 Likely · 1 Possible');
  expect(account.textContent).toContain('Password-reset or verification mail; Policy-change mail');
  expect(screen.getAllByText(INFERENCE_CAPTION)).toHaveLength(1);
});

it('preserves the full company-page bases for receipt and shipping inferences', () => {
  const candidate = {
    ...resultFor().candidates[0]!,
    signals: canonicalSignals(['ACCOUNT_RECOVERY', 'TRANSACTION', 'SHIPPING']),
  };
  render(<HoldingsCard candidate={candidate} />);
  expect(
    screen.getByText('A receipt, invoice or order confirmation was sent to you.'),
  ).toBeTruthy();
  expect(screen.getByText('A shipping or delivery message was sent to you.')).toBeTruthy();
});
