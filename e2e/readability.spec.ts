import { expect, Locator, Page, test } from '@playwright/test';
import { noOverflow } from './helpers';
import { INFERENCE_CAPTION } from '../lib/presentation/holdings';
import { BREACH_DISCLAIMER } from '../lib/domain/breaches';

async function fourCompanies(page: Page) {
  const message = (domain: string, subject: string) =>
    `From sample@example.test Tue Sep  8 12:00:00 2026\nFrom: sample@${domain}\nSubject: ${subject}\n\nSynthetic body\n`;
  await page.goto('/import');
  await page.getByLabel('Choose your mail export (.mbox)').setInputFiles({
    name: 'synthetic-four-companies.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(
      message('shop.example', 'Your delivery') +
        message('shop.example', 'Receipt') +
        message('account.example', 'Password reset') +
        message('policy.example', 'Privacy policy') +
        message('newsletter.example', 'News'),
    ),
  });
  await page.getByRole('button', { name: 'Confirm all 3 strong matches', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm these 3 suggestions', exact: true }).click();
  await page.getByRole('button', { name: /Show weak matches/ }).click();
  await page.getByRole('button', { name: 'Confirm newsletter.example', exact: true }).click();
}

async function tableSemantics(page: Page, table: Locator) {
  const caption = table.locator('caption');
  await expect(caption).toHaveCount(1);
  await expect(caption).toBeVisible();
  await expect(table).toHaveAccessibleName(await caption.innerText());
  const columns = page.viewportSize()!.width < 720 ? 2 : 3;
  await expect(table.locator('thead th[scope="col"]')).toHaveCount(columns);
  for (const row of await table.locator('tbody tr').all()) {
    await expect(row.locator('th[scope="row"]')).toHaveCount(1);
    await expect(row.locator(':scope > th, :scope > td')).toHaveCount(columns);
  }
  expect(await caption.evaluate((el) => getComputedStyle(el).captionSide)).toBe('top');
  await noOverflow(page);
  await expect(page.locator('[aria-level="1"]')).toHaveCount(1);
  const smallControls = await page.getByRole('button').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => el.textContent),
  );
  expect(smallControls).toEqual([]);
}

test('four-company readability measurements and accessible responsive tables', async ({
  page,
}, info) => {
  const errors: string[] = [],
    requests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => {
    if (
      new URL(r.url()).origin !== 'http://127.0.0.1:4173' ||
      !['GET', 'HEAD'].includes(r.method()) ||
      r.postData()
    )
      requests.push(r.url());
  });
  await fourCompanies(page);
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByText('4 confirmed mail companies', { exact: true })).toBeVisible();
  const overview = await page.locator('body').innerText();
  const summary = await page.getByTestId('footprint-summary').innerText();
  const table = page.getByRole('table', { name: INFERENCE_CAPTION, exact: true });
  await tableSemantics(page, table);
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(
    table.getByRole('rowheader', { name: /May hold: account details/ }).locator('..'),
  ).toContainText('1 Likely · 1 Possible');
  for (const row of await table.locator('tbody tr').all()) {
    await expect(row).toContainText(/Likely|Possible/);
    const text = (await row.innerText()).replace(/Likely holds/g, '').replace(/May hold/g, '');
    expect(text).not.toMatch(/\b(has|holds|stores|collected)\b/i);
  }
  await table.locator('caption').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('table-overview.png') });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Open shop.example', exact: true }).click();
  const company = await page.locator('body').innerText();
  const holdings = await page.getByTestId('holdings-card').innerText();
  await tableSemantics(page, table);
  await expect(table.locator('tbody tr')).toHaveCount(3);
  await expect(page.getByTestId('policy-section').locator('table')).toHaveCount(0);
  await table.locator('caption').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('table-company.png') });
  await tableSemantics(page, page.getByTestId('breach-table'));
  const words = (text: string) => text.trim().split(/\s+/).length;
  console.log(
    JSON.stringify({
      viewport: info.project.name,
      overviewWords: words(overview),
      companyWords: words(company),
      summaryWords: words(summary),
      holdingsWords: words(holdings),
    }),
  );
  expect(words(overview)).toBeLessThan(435);
  expect(words(company)).toBeLessThan(561);
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});

test('multiple breach reports share attribution and long domains wrap in two-column tables', async ({
  page,
}, info) => {
  const longDomain = 'a-very-long-company-name-with-multiple-words.example';
  await page.goto('/import');
  await page.getByLabel('Choose your mail export (.mbox)').setInputFiles({
    name: 'synthetic-tables.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(
      `From sample@example.test Tue Sep  8 12:00:00 2026\nFrom: sample@linkedin.com\nSubject: Receipt\n\nBody\nFrom sample@example.test Tue Sep  8 12:00:00 2026\nFrom: sample@${longDomain}\nSubject: Your delivery\n\nBody\n`,
    ),
  });
  await page.getByRole('button', { name: 'Confirm all 2 strong matches', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm these 2 suggestions', exact: true }).click();
  await page.getByRole('button', { name: 'View my map', exact: true }).click();
  await page.getByRole('button', { name: `Open ${longDomain}`, exact: true }).click();
  await tableSemantics(page, page.getByTestId('holdings-table'));
  const breach = page.getByTestId('breach-table');
  await tableSemantics(page, breach);
  expect(
    await breach
      .locator('th[scope="row"]')
      .evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  ).toBe(true);
  await page.getByRole('button', { name: 'Back to companies', exact: true }).click();
  await page.getByRole('button', { name: 'Open LinkedIn', exact: true }).click();
  await tableSemantics(page, breach);
  await expect(breach.locator('tbody tr')).toHaveCount(2);
  for (const report of await page.getByTestId('breach-card').all())
    await expect(report).toContainText(BREACH_DISCLAIMER);
  await expect(breach.getByText(/Source: Have I Been Pwned · list retrieved/)).toHaveCount(1);
  await expect(breach.getByText(/Newer breaches are not included/)).toHaveCount(1);
  await breach.locator('caption').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('table-breaches.png') });
});
