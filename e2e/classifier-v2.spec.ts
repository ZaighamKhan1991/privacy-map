import { expect, test, Page } from '@playwright/test';
import { continueImportNavigation, noOverflow } from './helpers';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const pick = (page: Page, messages: [string, string][]) =>
  page.getByLabel('Choose your mail file (MBOX, with or without an extension)').setInputFiles({
    name: 'synthetic.mbox',
    mimeType: 'application/mbox',
    buffer: Buffer.from(
      messages
        .map(
          ([domain, subject]) =>
            `From synthetic@example.test Tue Sep  8 12:00:00 2026\nFrom: private@${domain}\nSubject: ${subject}\n\nPrivate body\n`,
        )
        .join(''),
    ),
  });

test('pruning preserves unticks and the footprint leads to public facts and requests', async ({
  page,
}, info) => {
  const external: string[] = [];
  page.on('request', (r) => {
    if (
      new URL(r.url()).origin !== 'http://127.0.0.1:4173' ||
      !['GET', 'HEAD'].includes(r.method())
    )
      external.push(r.url());
  });
  await page.goto('/import');
  await pick(page, [
    ['keep.test', 'Your order has shipped'],
    ['add.test', 'Here is your receipt'],
    ['reject.test', 'Password reset'],
    ['spotify.com', 'An ordinary bulletin'],
  ]);
  await button(page, 'Select keep.test').click();
  await button(page, 'Add add.test').click();
  await expect(button(page, 'Select keep.test')).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Reject reject.test').click();
  await expect(button(page, 'Select keep.test')).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Select spotify.com').click();
  await button(page, 'Add these 1 companies to my map').click();
  await expect(button(page, 'Select keep.test')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[aria-level="1"]')).toHaveCount(1);
  await noOverflow(page);
  await button(page, 'Select keep.test').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('classifier-v2-import.png') });
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'Overview').click();
  const summary = page.getByTestId('footprint-summary');
  await expect(summary).toContainText('Of the 2 companies that sent you mail:');
  await expect(summary).toContainText(
    '1 has selected policy facts reviewed here; 1 lacks reviewed policy information.',
  );
  await expect(summary).toContainText('Nothing here is a score');
  await expect(button(page, 'Ask companies what they hold')).toBeVisible();
  await expect(page.locator('[aria-level="1"]')).toHaveCount(1);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('classifier-v2-overview.png') });
  await button(page, 'View companies').click();
  await button(page, 'Open Spotify').click();
  await expect(page.getByTestId('policy-section')).toContainText('Source excerpt:');
  await expect(page.getByTestId('policy-section')).toContainText('Reviewed:');
  await expect(page.getByTestId('policy-section').getByTestId('holding-inference')).toHaveCount(0);
  expect(external).toEqual([]);
});

test('old saved signals stay as provenance until the user confirms a fresh read', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const key = 'privacy-map:personal:v2';
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          remember: true,
          rememberImports: true,
          importConsentVersion: 3,
          companyIds: ['spotify'],
          progress: { 'request-access-spotify': 'DONE' },
          imports: {
            discovered: [],
            confirmed: {
              spotify: {
                domain: 'spotify.com',
                signal: 'SHIPPING',
                signals: ['SHIPPING'],
                messageCount: 2,
                importedAt: '2026-09-08',
              },
            },
            importedOnlyIds: ['spotify'],
            pending: [],
            summary: null,
            rejectedDomains: ['removed.test', 'password.test'],
            newSourceRejectedDomains: ['password.test'],
          },
        }),
      );
  });
  await page.goto('/company/spotify');
  const holdings = page.getByTestId('holdings-card');
  await expect(holdings).toContainText('Classified by an earlier version');
  await expect(holdings.getByTestId('holding-inference')).toHaveCount(1);
  await expect(holdings.getByTestId('holding-inference')).not.toContainText('postal address');
  await button(page, 'Re-import to refresh').click();
  await pick(page, [['spotify.com', 'Your order has shipped']]);
  await expect(button(page, 'Add spotify.com')).toBeVisible();
  const readSaved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('privacy-map:personal:v2')!));
  const before = await readSaved();
  expect(before.imports.confirmed.spotify).toMatchObject({
    signal: 'SHIPPING',
    classifierVersion: 1,
    importedAt: '2026-09-08',
  });
  await button(page, 'Add spotify.com').click();
  await expect
    .poll(async () => (await readSaved()).imports.confirmed.spotify.classifierVersion)
    .toBe(2);
  const after = await readSaved();
  expect(after.companyIds).toEqual(before.companyIds);
  expect(after.progress).toEqual(before.progress);
  expect(after.imports.rejectedDomains).toEqual(before.imports.rejectedDomains);
  expect(after.imports.newSourceRejectedDomains).toEqual(before.imports.newSourceRejectedDomains);
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'Open Spotify').click();
  await expect(page.getByTestId('holdings-card').getByTestId('holding-inference')).toHaveCount(2);
  await expect(page.getByTestId('holdings-card')).toContainText(
    'Likely holds: your postal address',
  );
  await noOverflow(page);
});
