import { expect, Page, test } from '@playwright/test';
import { continueImportNavigation, noOverflow } from './helpers';
import { MAIL_LIST_CAPTION } from '../lib/presentation/public-summary';
import { ENGLISH_RESULT_CAPTION } from '../lib/presentation/import-review';
import { BREACH_DISCLAIMER } from '../lib/domain/breaches';
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
// Invented contact history. Real domains are only exact-match targets in the bundled public list.
const domains = [
  'linkedin.com',
  'spotify.com',
  'adobe.com',
  'dropbox.com',
  'canva.com',
  'lastpass.com',
  'myspace.com',
  'tumblr.com',
  'dailymotion.com',
  '126.com',
  ...Array.from({ length: 42 }, (_, i) => `sender-${String(i + 1).padStart(2, '0')}.example`),
];
const mbox = domains
  .map(
    (d, i) =>
      `From sample@example.test Tue ${i % 2 ? 'Sep' : 'Jan'}  8 12:00:00 ${2020 + (i % 7)}\nFrom: sample@${d}\nSubject: ${i < 6 ? 'Password reset' : 'Noticias de la semana'}\n\nSynthetic body\n`,
  )
  .join('');
const words = (text: string) => text.trim().split(/\s+/).length;

test('52-company public-record overview, dated review, and large-group map stay honest and usable', async ({
  page,
}, info) => {
  const external: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (
      new URL(r.url()).origin !== 'http://127.0.0.1:4173' ||
      !['GET', 'HEAD'].includes(r.method())
    )
      external.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/import');
  await expect(btn(page, 'Read from Gmail')).toHaveCount(0);
  await expect(btn(page, 'Advanced')).toBeVisible();
  await page
    .getByLabel('Choose your mail file (MBOX, with or without an extension)')
    .setInputFiles({
      name: 'synthetic-52.mbox',
      mimeType: 'application/mbox',
      buffer: Buffer.from(mbox),
    });
  await expect(page.getByText(ENGLISH_RESULT_CAPTION, { exact: true })).toBeVisible();
  await btn(page, 'Newest envelope month').click();
  await expect(page.getByTestId('review-candidate').first()).toContainText('2026-09');
  await expect(btn(page, 'Add these 6 companies to my map')).toBeEnabled();
  await btn(page, 'Oldest envelope month').click();
  await expect(page.getByTestId('review-candidate').first()).toContainText('linkedin.com');
  await expect(page.getByTestId('review-candidate').first()).toContainText('2020-01');
  await noOverflow(page);
  await page.getByRole('group', { name: 'Review order' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('front-page-import-52.png') });
  await page
    .getByTestId('review-candidate')
    .first()
    .getByText('Envelope months in this file: 2020-01', { exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('front-page-import-row-52.png') });
  await btn(page, 'Select all 52').click();
  await btn(page, 'Add these 52 companies to my map').click();
  await btn(page, 'Overview').click();
  await continueImportNavigation(page);
  const framing = page.getByText(MAIL_LIST_CAPTION, { exact: true });
  await expect(framing).toBeVisible();
  await expect(
    page.getByText('Of the 52 companies that sent you mail:', { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('footprint-summary')).toContainText(
    '2 have selected policy facts reviewed here; 50 lack reviewed policy information.',
  );
  await expect(page.getByTestId('check-summary')).toHaveCount(0);
  await expect(btn(page, 'View AI Privacy')).toHaveCount(0);
  const table = page.getByTestId('overview-breach-table');
  await expect(table.locator('thead th[scope="col"]')).toHaveCount(
    info.project.name === 'desktop' ? 4 : 2,
  );
  expect(
    await framing.evaluate((el) =>
      Boolean(
        el.compareDocumentPosition(
          document.querySelector('[data-testid="overview-breach-table"]')!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ),
  ).toBe(true);
  const pageWords: number[] = [],
    reports: string[] = [];
  let sawUnverified = false;
  do {
    const rows = table.locator('tbody tr');
    expect(await rows.count()).toBeLessThanOrEqual(3);
    for (const row of await rows.all()) {
      expect((await row.innerText()).split(BREACH_DISCLAIMER)).toHaveLength(2);
      reports.push(await row.innerText());
    }
    sawUnverified ||= (await table.innerText()).includes('No · unverified');
    await expect(table.locator('caption')).toHaveCount(1);
    await expect(
      table.getByRole('button', { name: 'Source: Have I Been Pwned ↗', exact: true }),
    ).toHaveCount(1);
    pageWords.push(words(await page.locator('body').innerText()));
    expect(pageWords.at(-1)).toBeLessThan(435);
    await noOverflow(page);
    if (await btn(page, 'Next reports').isDisabled()) break;
    await btn(page, 'Next reports').click();
  } while (true);
  expect(new Set(reports).size).toBe(reports.length);
  expect(reports.length).toBe(9);
  expect(sawUnverified).toBe(true);
  console.log(
    JSON.stringify({
      fixture: '52 companies, 46 BULK, 6 stronger, 2 catalog',
      viewport: info.project.name,
      overviewPageWords: pageWords,
      reports: reports.length,
    }),
  );
  while (await btn(page, 'Previous reports').isEnabled())
    await btn(page, 'Previous reports').click();
  await framing.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('front-page-overview-52.png') });
  await table.locator('tbody tr').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('front-page-incidents-52.png') });
  const smallControls = await page.getByRole('button').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => el.textContent),
  );
  expect(smallControls).toEqual([]);
  await btn(page, 'Explore map').click();
  await expect(btn(page, 'Ownership')).toHaveCount(0);
  // Expand the large email-only node without switching to the list view.
  await page.getByRole('button', { name: /Email clue only.*46|46.*Email clue only/ }).click();
  await expect(btn(page, 'Map view')).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByText('Inside this group · Companies 1–10 of 46', { exact: true }),
  ).toBeVisible();
  await btn(page, 'Next companies').click();
  await expect(
    page.getByText('Inside this group · Companies 11–20 of 46', { exact: true }),
  ).toBeVisible();
  await noOverflow(page);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('an all-BULK non-English result explains the language limit and saved JSON excludes envelope months', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'privacy-map:personal:v2',
      JSON.stringify({
        version: 2,
        remember: true,
        rememberImports: true,
        importConsentVersion: 3,
        companyIds: [],
        progress: {},
        imports: {
          discovered: [],
          confirmed: {},
          importedOnlyIds: [],
          pending: [],
          summary: null,
          rejectedDomains: [],
        },
      }),
    ),
  );
  await page.goto('/import');
  await page
    .getByLabel('Choose your mail file (MBOX, with or without an extension)')
    .setInputFiles({
      name: 'synthetic-es.mbox',
      mimeType: 'application/mbox',
      buffer: Buffer.from(
        'From sample@example.test Tue Feb  8 12:00:00 2011\nFrom: sample@uno.example\nSubject: Tu pedido fue enviado\n\nSynthetic\nFrom sample@example.test Tue Jan  8 12:00:00 2025\nFrom: sample@dos.example\nSubject: Tu recibo\n\nSynthetic\n',
      ),
    });
  await expect(page.getByText(ENGLISH_RESULT_CAPTION, { exact: true })).toBeVisible();
  await expect(page.getByText('Other email · Weak', { exact: true })).toHaveCount(2);
  await btn(page, 'Newest envelope month').click();
  await expect(page.getByTestId('review-candidate').first()).toContainText('dos.example');
  await btn(page, 'Oldest envelope month').click();
  await expect(page.getByTestId('review-candidate').first()).toContainText('uno.example');
  await btn(page, 'Select all 2').click();
  await btn(page, 'Add these 2 companies to my map').click();
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('privacy-map:personal:v2')!).companyIds.length,
      ),
    )
    .toBe(2);
  const saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2')!);
  expect(saved).not.toMatch(/2011-02|2025-01|firstMonth|lastMonth|monthRanges|pedido|recibo/);
  await page.reload();
  await expect(page.getByText(/Envelope months in this file/)).toHaveCount(0);
});
