import { expect, Page, test } from '@playwright/test';
import { Buffer } from 'node:buffer';

const key = 'privacy-map:personal:v2';
const privateParts = ['SENTINEL_filename', 'SENTINEL_address', 'SENTINEL_subject', 'SENTINEL_body'];
const msg = (domain: string, subject: string) =>
  `From export@example.test Tue Sep  8 12:00:00 2026\nFrom: Service <SENTINEL_address@${domain}>\nSubject: ${subject} SENTINEL_subject\n\nSENTINEL_body\n\n`;
const fixture = [
  msg('acme.test', 'Password reset'),
  msg('spotify.com', 'Your order'),
  msg('bbc.co.uk', 'Welcome to'),
  msg('newsletter.test', 'Hello'),
  msg('sendgrid.net', 'Receipt'),
].join('');
const pick = (page: Page, content = fixture) =>
  page.getByLabel('Choose your mail export (.mbox)').setInputFiles({
    name: 'SENTINEL_filename.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(content),
  });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function settings(page: Page) {
  await button(page, 'Settings').click();
}
async function importScreen(page: Page) {
  await button(page, 'Import mail export').click();
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('input, [role="button"], [role="heading"]')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
        })
        .map((el) => el.textContent),
    ),
  ).toEqual([]);
}
async function noRawStorage(page: Page) {
  const saved = await page.evaluate(() =>
    JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }),
  );
  for (const part of privateParts) expect(saved).not.toContain(part);
}

test('local import requires review, preserves rejections, and shows separate evidence without uploads', async ({
  page,
}, info) => {
  const network: string[] = [],
    errors: string[] = [];
  page.on('request', (req) => {
    if (
      new URL(req.url()).origin !== 'http://127.0.0.1:4173' ||
      !['GET', 'HEAD'].includes(req.method()) ||
      req.postData()
    )
      network.push(`${req.method()} ${req.url()}`);
  });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/import');
  await expect(page.getByText(/Your file is read on this device and never uploaded/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await pick(page);
  await expect(page.getByText(/Reading complete/)).toBeVisible();
  await expect(button(page, 'Confirm acme.test')).toBeVisible();
  await expect(button(page, 'Confirm newsletter.test')).toHaveCount(0);
  await expect(button(page, 'Confirm sendgrid.net')).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('import-instructions.png'), fullPage: true });
  await button(page, 'Confirm acme.test').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('import-review.png') });
  // Visit map through SPA navigation so the session is kept; nothing auto-joined it.
  await button(page, 'View my map').click();
  await expect(button(page, 'Open acme.test')).toHaveCount(0);
  await importScreen(page);
  await button(page, 'Reject spotify.com').click();
  await button(page, 'Confirm acme.test').click();
  await pick(page);
  await expect(button(page, 'Confirm bbc.co.uk')).toBeVisible();
  await expect(button(page, 'Confirm acme.test')).toHaveCount(0);
  await expect(button(page, 'Confirm spotify.com')).toHaveCount(0);
  await button(page, 'Show weak matches').click();
  await expect(button(page, 'Confirm newsletter.test')).toBeVisible();
  await button(page, 'Forget this import').click();
  await expect(page.getByRole('heading', { name: 'What was read' })).toHaveCount(0);
  await expect(button(page, 'Confirm newsletter.test')).toHaveCount(0);
  await button(page, 'View my map').click();
  await expect(button(page, 'Open acme.test')).toBeVisible();
  await expect(
    page.getByTestId('graph-canvas').locator('line[stroke-dasharray="2 4"]'),
  ).toHaveCount(1);
  await button(page, 'View import evidence: acme.test').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Found in your own export', { exact: true })).toBeVisible();
  await expect(dialog.getByText('No supporting excerpt available.', { exact: true })).toBeVisible();
  await expect(dialog.getByText(/not proof of an account/)).toBeVisible();
  for (const part of privateParts) await expect(dialog).not.toContainText(part);
  await button(page, 'Close panel').click();
  await button(page, 'Open acme.test').click();
  await expect(
    page.getByRole('heading', { name: 'Discovered domain · not reviewed' }),
  ).toBeVisible();
  await expect(page.getByText(/Policy information not yet reviewed/)).toBeVisible();
  await button(page, 'Shopping').click();
  await expect(button(page, 'Shopping')).toHaveAttribute('aria-pressed', 'true');
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('import-company.png'), fullPage: true });
  await noRawStorage(page);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});

test('Remember alone never saves import details; separate consent survives reload and can be revoked', async ({
  page,
}) => {
  await page.goto('/settings');
  await button(page, 'Remember on this device').click();
  await importScreen(page);
  await pick(page);
  await button(page, 'Confirm spotify.com').click();
  await button(page, 'Confirm acme.test').click();
  await button(page, 'Reject bbc.co.uk').click();
  expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key))!)).toMatchObject({
    rememberImports: false,
    companyIds: [],
    progress: {},
  });
  await settings(page);
  await button(page, 'Save confirmed import details on this device').click();
  const saved = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key))!);
  expect(saved.rememberImports).toBe(true);
  expect(saved.imports).toMatchObject({
    pending: [],
    summary: null,
    rejectedDomains: ['bbc.co.uk'],
  });
  await noRawStorage(page);
  await importScreen(page);
  await button(page, 'View my map').click();
  await button(page, 'Open acme.test').click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'acme.test' })).toBeVisible();
  await settings(page);
  await button(page, 'Stop saving import details').click();
  expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key))!)).toEqual({
    version: 2,
    remember: true,
    rememberImports: false,
    companyIds: [],
    progress: {},
  });
  await page.reload();
  await importScreen(page);
  await button(page, 'View my map').click();
  await expect(button(page, 'Open acme.test')).toHaveCount(0);
  await expect(button(page, 'Open Spotify')).toHaveCount(0);
});

test('cancel, forget, and leaving the import route cancel a pending stream', async ({ page }) => {
  await page.goto('/import');
  await page.evaluate(() => {
    document.documentElement.dataset.cancelled = '0';
    File.prototype.stream = function () {
      return new ReadableStream({
        cancel() {
          document.documentElement.dataset.cancelled = String(
            Number(document.documentElement.dataset.cancelled) + 1,
          );
        },
      });
    };
  });
  await pick(page);
  await expect(page.getByRole('progressbar', { name: 'Mail import progress' })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Reading on this device' }),
  ).toHaveAttribute('aria-live', 'polite');
  await button(page, 'Cancel reading').click();
  await expect(page.getByLabel('Choose your mail export (.mbox)')).toBeEnabled();
  await pick(page);
  await button(page, 'Forget this import').click();
  await expect(page.getByLabel('Choose your mail export (.mbox)')).toBeEnabled();
  await pick(page);
  await settings(page);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.cancelled))
    .toBe('3');
  await button(page, 'Switch to demo').click();
  await page.goBack();
  await expect(page).toHaveURL(/\/import$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await button(page, 'Switch to personal import').click();
  await expect(button(page, 'Confirm acme.test')).toHaveCount(0);
});

test('legacy consent is not migrated and storage failures remain visible inside a dialog', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'privacy-map:personal:v1',
      JSON.stringify({ version: 1, remember: true, companyIds: ['gmail'], progress: {} }),
    );
  });
  await page.goto('/settings');
  await expect(page.getByRole('alert')).toContainText('not loaded or migrated');
  await button(page, 'Remember on this device').click();
  await importScreen(page);
  await button(page, 'View my map').click();
  await button(page, 'Add or remove companies').click();
  await button(page, 'Add Gmail').click();
  await button(page, 'View my map').click();
  await button(page, 'Open Gmail').click();
  await button(page, 'Open instructions').click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (this === localStorage) throw new DOMException('Quota', 'QuotaExceededError');
      original.call(this, k, v);
    };
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Mark done', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Could not save');
});

test('long domains fit and the empty company route has one main heading', async ({
  page,
}, info) => {
  const domain = `${'long'.repeat(15)}.test`;
  await page.goto('/import');
  await pick(page, msg(domain, 'Receipt'));
  await expect(button(page, `Confirm ${domain}`)).toBeVisible();
  await noOverflow(page);
  await button(page, `Confirm ${domain}`).click();
  await button(page, 'View my map').click();
  await noOverflow(page);
  await page
    .getByTestId('graph-canvas')
    .screenshot({ path: info.outputPath('long-import-domain.png') });
  await button(page, `Open ${domain}`).click();
  await noOverflow(page);
  await page.goto('/company/missing');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Company not in this workspace' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
});
