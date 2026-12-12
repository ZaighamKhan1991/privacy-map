// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import IncidentTable from '../components/IncidentTable';
import FootprintSummary from '../components/FootprintSummary';
import WebsiteTrackers from '../components/WebsiteTrackers';
import { publicWebsiteRequests } from '../lib/domain/trackers';
import { catalog } from '../lib/data/catalog';
import { BREACH_DISCLAIMER, checkCompanyBreaches } from '../lib/domain/breaches';
import { publicSummary, MAIL_LIST_CAPTION } from '../lib/presentation/public-summary';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { allCompanies } from '../lib/import/workspace';
import { resultFor } from './import-fixture';

const context = vi.hoisted(() => ({ value: {} as Record<string, unknown>, width: 1440 }));
vi.mock('../lib/workspace-context', () => ({ useWorkspace: () => context.value }));
vi.mock('react-native', async (original) => ({
  ...(await original<object>()),
  useWindowDimensions: () => ({ width: context.width, height: 1000, scale: 1, fontScale: 1 }),
}));
vi.mock('../components/DataTable', () => import('../components/DataTable.web'));
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
vi.mock('expo-router', () => ({ router: { push: vi.fn() } }));
vi.mock('../lib/domain/trackers', async (original) => ({
  ...(await original<object>()),
  publicWebsiteRequests: vi.fn(() => []),
}));
afterEach(() => {
  cleanup();
  context.width = 1440;
});
const company = { ...catalog.companies[0]!, id: 'synthetic', domain: 'synthetic.example' };
const check = checkCompanyBreaches(company, {
  retrievedAt: '2026-09-09',
  breaches: Array.from({ length: 12 }, (_, i) => ({
    name: `Synthetic${i}`,
    title: `Synthetic report ${i}`,
    domain: company.domain,
    breachDate: `20${String(i + 10)}-01-02`,
    dataClasses: ['Email addresses', 'Passwords'],
    isVerified: i !== 1,
  })),
})!;
const incidents = check.sources.map((s) => ({ company, record: s.record }));

it.each([1440, 390, 320])(
  'renders all 12 incident rows with verified distinctions and one attribution at %ipx',
  (width) => {
    context.width = width;
    const rendered = render(<IncidentTable incidents={incidents} date="2026-09-09" />);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(width < 720 ? 2 : 4);
    expect(within(table).getByRole('columnheader', { name: /Verified/ })).toBeTruthy();
    expect(screen.getAllByText(BREACH_DISCLAIMER)).toHaveLength(12);
    expect(screen.getAllByText(/List retrieved 2026-09-09/)).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Source: Have I Been Pwned/ })).toHaveLength(1);
    expect(screen.getByText('Synthetic report 1: unverified breach report')).toBeTruthy();
    expect(screen.getByText('No · unverified')).toBeTruthy();
    for (const row of screen.getAllByTestId('overview-incident')) {
      expect(row.textContent).toContain(company.domain);
      expect(row.textContent).toContain('Email addresses, Passwords');
      expect(row.querySelector('th')?.getAttribute('scope')).toBe('row');
    }
    expect(check.findings.every((f) => f.identityMatched === false)).toBe(true);
    expect(check.findings.filter((f) => !f.supported)).toHaveLength(1);
    // Standalone rendered 12-row fixture for a real 320px Chrome geometry check.
    if (width === 320)
      writeFileSync(
        join(tmpdir(), 'privacy-map-12-incidents.html'),
        `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">${Array.from(
          document.styleSheets,
        )
          .map(
            (sheet) =>
              `<style>${Array.from(sheet.cssRules)
                .map((rule) => rule.cssText)
                .join('\n')}</style>`,
          )
          .join('')}</head><body style="margin:16px">${rendered.container.innerHTML}</body></html>`,
      );
  },
);

it.each([0, 1, 3])('counts only selected companies and access tasks at %i', (n) => {
  const ids = ['spotify', 'linkedin', 'amazon'].slice(0, n);
  const companies = catalog.companies.filter((c) => ids.includes(c.id));
  const workspace = {
    companyIds: ids,
    progress: Object.fromEntries(ids.map((id) => [`request-access-${id}`, 'DONE' as const])),
  };
  const checks = Object.fromEntries(
    companies.map((c) => [
      c.id,
      checkCompanyBreaches(c, {
        retrievedAt: '2026-09-09',
        breaches: [{ ...incidents[0]!.record, domain: c.domain }],
      })!,
    ]),
  );
  // Unselected reports and unrelated completion cannot enter the summary.
  checks.extra = check;
  const summary = publicSummary(workspace, catalog.companies, catalog, checks);
  expect(summary.breach).toBe(
    `${n} ${n === 1 ? 'appears' : 'appear'} in the public breach list — ${n} ${n === 1 ? 'report' : 'reports'}${n ? ' dated 2010' : ''}. ${n} publisher-verified; 0 unverified.`,
  );
  expect(summary.policies).toBe(
    `${n} ${n === 1 ? 'has' : 'have'} selected policy facts reviewed here; 0 lack reviewed policy information.`,
  );
  expect(summary.requests).toContain(
    `${n} ${n === 1 ? 'company has' : 'companies have'} a data-access request marked Done by you`,
  );
  expect(summary.provenance).toBe(
    `0 are here from confirmed mail records; ${n} ${n === 1 ? 'lacks' : 'lack'} mail evidence.`,
  );
});

it('places visible mail framing above incident data and names missing policy information', () => {
  const result = resultFor('synthetic.example');
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: result.candidates,
  });
  const companies = allCompanies(state.personal, catalog);
  const selected = companies.find((c) => state.personal.companyIds.includes(c.id))!;
  context.value = {
    workspace: state.personal,
    companies,
    data: catalog,
    breachChecks: { [selected.id]: check },
  };
  render(<FootprintSummary wide={false} />);
  const framing = screen.getByText(MAIL_LIST_CAPTION),
    table = screen.getByRole('table');
  expect(framing.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(framing.closest('details,[hidden]')).toBeNull();
  expect(
    screen.getByText(
      '0 have selected policy facts reviewed here; 1 lacks reviewed policy information.',
    ),
  ).toBeTruthy();
  expect(
    screen.getByText('1 is here from confirmed mail records; 0 lack mail evidence.'),
  ).toBeTruthy();
  expect(screen.getAllByTestId('overview-incident')).toHaveLength(3);
});

it.each([0, 1, 4])('labels %i sampled website requests before opening', (count) => {
  vi.mocked(publicWebsiteRequests).mockReturnValue(
    Array.from({ length: count }, () => ({}) as ReturnType<typeof publicWebsiteRequests>[number]),
  );
  render(<WebsiteTrackers domain="synthetic.example" />);
  expect(
    screen.getByRole('button', {
      name: count
        ? `Explore ${count} sampled website ${count === 1 ? 'request' : 'requests'}`
        : 'No match in this US sample',
    }),
  ).toBeTruthy();
});

it('adds exactly six fixed-date official reviews while preserving original reviews and task IDs', () => {
  const hosts = {
    amazon: 'digprjsurvey.amazon.com',
    linkedin: 'www.linkedin.com',
    uber: 'www.uber.com',
    airbnb: 'assets.airbnb.com',
    netflix: 'help.netflix.com',
    instagram: 'privacycenter.instagram.com',
  };
  for (const [id, host] of Object.entries(hosts)) {
    const facts = catalog.facts.filter((f) => f.companyId === id);
    expect(facts).toHaveLength(1);
    expect(facts[0]!.value).toBe('Conditional');
    const source = catalog.evidence.find((e) => e.id === facts[0]!.evidenceId)!;
    expect(source).toMatchObject({
      sourceKind: 'OFFICIAL_POLICY',
      scope: 'GENERAL_POLICY',
      reviewedAt: '2026-09-27',
      retrievedAt: '2026-09-27',
      isDemo: false,
    });
    expect(new URL(source.url!).hostname).toBe(host);
    for (const field of ['excerpt', 'region', 'conditions', 'limitations'] as const)
      expect(source[field]!.length).toBeGreaterThan(10);
    expect(catalog.actions.some((a) => a.id === `${id}-review`)).toBe(true);
  }
  expect(
    new Set(catalog.facts.filter((f) => f.value !== 'Unknown').map((f) => f.companyId)).size,
  ).toBe(9);
  expect(catalog.evidence.find((e) => e.id === 'gmail-content-ads')!.reviewedAt).toBe('2026-09-07');
});
