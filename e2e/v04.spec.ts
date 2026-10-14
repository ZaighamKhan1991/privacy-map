import { continueImportNavigation } from './helpers';
import { expect, Page, test } from '@playwright/test';
import { discoveredId } from '../lib/data/senders';
import { INFERENCE_CAPTION } from '../lib/presentation/holdings';
import { BREACH_DISCLAIMER } from '../lib/domain/breaches';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const message = (domain: string, subject: string) =>
  `From sample@example.test Tue Sep  8 12:00:00 2026\nFrom: PRIVATE_SENDER@${domain}\nSubject: [PRIVATE_SUBJECT] ${subject}\n\nPRIVATE_BODY\n`;
const pick = (page: Page, text: string) =>
  page.getByLabel('Choose your mail file (MBOX, with or without an extension)').setInputFiles({
    name: 'PRIVATE_FILENAME.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(text),
  });
async function bounds(page: Page) {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('input,[role="button"],[role="heading"]')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
        })
        .map((el) => el.textContent),
    ),
  ).toEqual([]);
}

test('inferences, exact bulk review, company breach history and requests work offline', async ({
  page,
}, info) => {
  const external: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== 'http://127.0.0.1:4173' || r.method() !== 'GET' || r.postData())
      external.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          (window as unknown as { copiedTemplate: string }).copiedTemplate = value;
        },
      },
    });
    HTMLAnchorElement.prototype.click = function () {
      (window as unknown as { draft: unknown }).draft = {
        href: this.href,
        rel: this.rel,
        referrerPolicy: this.referrerPolicy,
      };
    };
  });
  await page.goto('/import');
  await pick(
    page,
    message('acme.example', 'Your order has shipped') +
      message('acme.example', 'Your receipt #AX382') +
      message('adobe.com', 'Password reset') +
      message('newsletter.example', 'Hello'),
  );
  await expect(button(page, 'Add these 2 companies to my map')).toBeVisible();
  await expect(page.getByText('Likely holds: your postal address', { exact: true })).toBeVisible();
  for (const table of await page
    .getByRole('table', { name: INFERENCE_CAPTION, exact: true })
    .all()) {
    await expect(table.locator('caption')).toHaveCount(1);
    await expect(table.locator('caption')).toBeVisible();
  }
  await expect(button(page, 'Select acme.example')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Select adobe.com')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Select newsletter.example')).toHaveAttribute('aria-pressed', 'false');
  await page.getByLabel('Filter site domains').fill('acme');
  await expect(button(page, 'Clear selection')).toBeVisible();
  await page.getByLabel('Filter site domains').fill('');
  await button(page, 'Add these 2 companies to my map').click();
  await expect(button(page, 'Add acme.example')).toHaveCount(0);
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await expect(
    page.getByTestId('graph-canvas').locator('line[stroke-dasharray="2 4"]'),
  ).toHaveCount(2);
  await expect(page.getByTestId(`graph-node-${discoveredId('adobe.com')}`)).toContainText(
    'Breach report',
  );
  await bounds(page);
  await button(page, 'Open acme.example').click();
  await expect(page.getByTestId('policy-section')).not.toContainText('Inferred from your mail');
  await expect(page.getByTestId('policy-section').getByTestId('holding-inference')).toHaveCount(0);
  await expect(page.getByText('Not found in this check', { exact: true })).toBeVisible();
  await button(page, 'Back to companies').click();
  await button(page, 'Open adobe.com').click();
  const reports = page.getByTestId('breach-card');
  expect(await reports.count()).toBeGreaterThan(0);
  for (const report of await reports.all()) await expect(report).toContainText(BREACH_DISCLAIMER);
  await bounds(page);
  await reports.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('company-breach.png') });
  await button(page, 'Prepare data request for adobe.com').click();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText('common convention, not a verified contact');
  await expect(panel).toContainText('[YOUR FULL NAME]');
  await expect(panel.locator('input,textarea')).toHaveCount(0);
  await button(page, 'Copy request text').click();
  await expect(panel).toContainText('Nothing was sent');
  await button(page, 'Open email draft to suggested address ↗').click();
  await page.screenshot({ path: info.outputPath('request-template.png') });
  const draft = await page.evaluate(
    () =>
      (window as unknown as { draft: { href: string; rel: string; referrerPolicy: string } }).draft,
  );
  expect(draft.href).toContain('mailto:privacy@adobe.com?');
  expect(draft.rel).toBe('noopener noreferrer');
  expect(draft.referrerPolicy).toBe('no-referrer');
  await button(page, 'Close panel').click();
  const task = page.getByTestId(`request-action-request-access-${discoveredId('adobe.com')}`);
  await expect(task).toContainText('Opening requested — not verified');
  await expect(task).not.toContainText('Marked done by you');
  await button(page, 'Overview').click();
  await expect(page.getByRole('heading', { name: 'What the public record says' })).toBeVisible();
  await expect(
    page.getByText('Of the 2 companies that sent you mail:', { exact: true }),
  ).toBeVisible();
  await button(page, 'Requests for breach-listed companies').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('holdings-overview.png') });
  await button(page, 'Requests for breach-listed companies').click();
  await expect(button(page, 'Prepare data request for adobe.com')).toBeVisible();
  await expect(button(page, 'Prepare data request for acme.example')).toHaveCount(0);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('holding groups distinguish mixed evidence and keep graph geometry legible', async ({
  page,
}, info) => {
  await page.goto('/import');
  await pick(
    page,
    Array.from({ length: 12 }, (_, i) =>
      message(
        `company${i}.example`,
        i < 6 ? 'Your package is out for delivery' : 'Your invoice is ready',
      ),
    ).join(''),
  );
  await button(page, 'Add these 12 companies to my map').click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await expect(page.getByText(/2 possible-holdings groups/)).toBeVisible();
  await expect(page.getByTestId('graph-node-holding-POSTAL_ADDRESS')).toContainText('6');
  await expect(page.getByTestId('graph-node-holding-BILLING')).toContainText('6');
  await bounds(page);
  await page.getByTestId('graph-canvas').screenshot({ path: info.outputPath('holdings-map.png') });
  await page.getByTestId('graph-node-holding-POSTAL_ADDRESS').getByRole('button').click();
  await expect(page.getByText('6 of 12 companies shown', { exact: true })).toBeVisible();
  await expect(button(page, 'Open company0.example')).toBeVisible();
  await expect(button(page, 'Open company6.example')).toHaveCount(0);
  await bounds(page);
});

test('generated request progress saves only under the right consent and can be removed', async ({
  page,
}) => {
  await page.goto('/settings');
  await button(page, 'Remember on this device').click();
  await button(page, 'Import mail export').click();
  await pick(page, message('acme.example', 'Your receipt #AX382'));
  await button(page, 'Add acme.example').click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'Open acme.example').click();
  const taskId = `request-access-${discoveredId('acme.example')}`;
  await page
    .getByTestId(`request-action-${taskId}`)
    .getByRole('button', { name: 'Mark done', exact: true })
    .click();
  let saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'));
  expect(saved).not.toContain(taskId);
  await button(page, 'Settings').click();
  await continueImportNavigation(page);
  await button(page, 'Save confirmed import details on this device').click();
  saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'));
  expect(saved).toContain(taskId);
  for (const text of [
    'PRIVATE_SENDER',
    'PRIVATE_SUBJECT',
    'PRIVATE_BODY',
    '[YOUR FULL NAME]',
    'mailto:',
  ])
    expect(saved).not.toContain(text);
  await page.reload();
  await button(page, 'Map').click();
  await button(page, 'Open acme.example').click();
  await expect(page.getByTestId(`request-action-${taskId}`)).toContainText('Marked done by you');
  await button(page, 'Remove acme.example from workspace').click();
  await button(page, 'Remove company').click();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).not.toContain(
    taskId,
  );
});
