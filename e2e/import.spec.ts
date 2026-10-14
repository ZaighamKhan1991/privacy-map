import { continueImportNavigation, noOverflow } from './helpers';
import { expect, Page, test } from '@playwright/test';
import { Buffer } from 'node:buffer';

const key = 'privacy-map:personal:v2';
const privateParts = ['SENTINEL_filename', 'SENTINEL_address', 'SENTINEL_subject', 'SENTINEL_body'];
const msg = (domain: string, subject: string) =>
  `From export@example.test Tue Sep  8 12:00:00 2026\nFrom: Service <SENTINEL_address@${domain}>\nSubject: SENTINEL_subject: ${subject}\n\nSENTINEL_body\n\n`;
const fixture = [
  msg('acme.test', 'Password reset'),
  msg('spotify.com', 'Your order confirmation'),
  msg('bbc.co.uk', 'Welcome to FableNest'),
  msg('newsletter.test', 'Hello'),
  msg('sendgrid.net', 'Your receipt #AX382'),
].join('');
const pick = (page: Page, content = fixture) =>
  page.getByLabel('Choose your mail file (MBOX, with or without an extension)').setInputFiles({
    name: 'SENTINEL_filename.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(content),
  });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function settings(page: Page) {
  await button(page, 'Settings').click();
  await continueImportNavigation(page);
}
async function importScreen(page: Page) {
  await button(page, 'Import mail export').click();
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
  await expect(button(page, 'Add acme.test')).toBeVisible();
  await expect(button(page, 'Add newsletter.test')).toBeVisible();
  await expect(button(page, 'Confirm sendgrid.net')).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('import-instructions.png'), fullPage: true });
  await button(page, 'Add acme.test').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('import-review.png') });
  // Visit map through SPA navigation so the session is kept; nothing auto-joined it.
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await expect(button(page, 'Open acme.test')).toHaveCount(0);
  await importScreen(page);
  await button(page, 'Reject spotify.com').click();
  await button(page, 'Add acme.test').click();
  await pick(page);
  await expect(button(page, 'Add bbc.co.uk')).toBeVisible();
  await expect(button(page, 'Add acme.test')).toHaveCount(0);
  await expect(button(page, 'Add spotify.com')).toHaveCount(0);
  await expect(button(page, 'Add newsletter.test')).toBeVisible();
  await button(page, 'Forget this import').click();
  await expect(page.getByRole('heading', { name: 'What was read' })).toHaveCount(0);
  await expect(button(page, 'Add newsletter.test')).toHaveCount(0);
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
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
  await button(page, 'Add spotify.com').click();
  await button(page, 'Add acme.test').click();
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
  await continueImportNavigation(page);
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
  await continueImportNavigation(page);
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
  await expect(
    page.getByLabel('Choose your mail file (MBOX, with or without an extension)'),
  ).toBeEnabled();
  await pick(page);
  await button(page, 'Forget this import').click();
  await expect(
    page.getByLabel('Choose your mail file (MBOX, with or without an extension)'),
  ).toBeEnabled();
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
  await expect(button(page, 'Add acme.test')).toHaveCount(0);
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
  await continueImportNavigation(page);
  await button(page, 'Add a reviewed company').click();
  await button(page, 'Add Gmail').click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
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
  await pick(page, msg(domain, 'Your receipt #AX382'));
  await expect(button(page, `Add ${domain}`)).toBeVisible();
  await noOverflow(page);
  await button(page, `Add ${domain}`).click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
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

for (const kind of ['strong', 'mixed', 'other-email'] as const) {
  test(`${kind} mail has an explicit actionable selection and adds the whole chosen set`, async ({
    page,
  }, info) => {
    await page.goto('/import');
    const subjects =
      kind === 'strong'
        ? ['Your receipt #AX382', 'Password reset', 'Your delivery is scheduled']
        : kind === 'mixed'
          ? ['Your receipt #AX382', 'Welcome to FableNest', 'Bonjour']
          : ['Bonjour', 'Hola', 'こんにちは'];
    const domains = subjects.map((_, i) => `sender${i}.test`);
    await pick(page, subjects.map((subject, i) => msg(domains[i]!, subject)).join(''));
    await expect(page.getByText(/Reading complete/)).toBeVisible();
    for (const [i, domain] of domains.entries()) {
      await expect(button(page, `Select ${domain}`)).toHaveAttribute(
        'aria-pressed',
        String(kind === 'strong' || (kind === 'mixed' && i < 2)),
      );
    }
    if (kind !== 'strong') {
      const weakCount = kind === 'mixed' ? 1 : 3;
      await expect(button(page, `Select all ${weakCount} other-email domains`)).toBeEnabled();
      await button(page, `Select all ${weakCount} other-email domains`).click();
    }
    const add = button(page, 'Add these 3 companies to my map');
    await expect(add).toBeEnabled();
    await noOverflow(page);
    await add.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`${kind}-import.png`) });
    await add.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button(page, 'Add these 0 companies to my map')).toBeDisabled();
    await button(page, 'View my map').click();
    await continueImportNavigation(page);
    for (const domain of domains) await expect(button(page, `Open ${domain}`)).toBeVisible();
    const primary = button(page, 'Import mail export');
    const picker = button(page, 'Add a reviewed company');
    await expect(primary).toHaveCSS('background-color', 'rgb(36, 102, 85)');
    await expect(picker).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByText(/A short list of hand-reviewed companies/)).toBeVisible();
    await noOverflow(page);
    await page.screenshot({ path: info.outputPath(`${kind}-map.png`) });
    await button(page, 'Overview').click();
    await expect(page.getByText(/Nothing here is a score/)).toBeVisible();
    await noOverflow(page);
    await page.screenshot({ path: info.outputPath(`${kind}-overview.png`) });
  });
}

test('unticking preserves pending domains and 50-row review controls fit at every viewport', async ({
  page,
}, info) => {
  await page.goto('/import');
  const domains = Array.from({ length: 50 }, (_, i) => `mail${i}.test`);
  await pick(page, domains.map((domain) => msg(domain, 'Your receipt #AX382')).join(''));
  await expect(button(page, 'Add these 50 companies to my map')).toBeEnabled();
  await button(page, 'Select mail0.test').click();
  await button(page, 'Select mail1.test').click();
  await button(page, 'Show 20 more suggestions').click();
  await button(page, 'Show 20 more suggestions').click();
  await expect(page.getByRole('button', { name: /^Select mail\d+\.test$/ })).toHaveCount(50);
  await noOverflow(page);
  const tooSmall = await page.locator('[role="button"], input').evaluateAll((controls) =>
    controls
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && (rect.width < 44 || rect.height < 44);
      })
      .map((el) => el.getAttribute('aria-label') ?? el.textContent),
  );
  expect(tooSmall).toEqual([]);
  await button(page, 'Add these 48 companies to my map').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('50-domains-import.png') });
  await button(page, 'Add these 48 companies to my map').click();
  await expect(button(page, 'Add mail0.test')).toBeVisible();
  await expect(button(page, 'Add mail1.test')).toBeVisible();
  await expect(button(page, 'Add mail2.test')).toHaveCount(0);
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'List view').click();
  for (const domain of domains.slice(0, 2))
    await expect(button(page, `Open ${domain}`)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Open mail\d+\.test$/ })).toHaveCount(48);
  await button(page, 'Import mail export').click();
  await expect(button(page, 'Add mail0.test')).toBeVisible();
  await expect(button(page, 'Add mail1.test')).toBeVisible();
});
