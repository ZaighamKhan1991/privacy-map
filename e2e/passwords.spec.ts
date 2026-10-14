import { expect, test } from '@playwright/test';
import { continueImportNavigation, noOverflow } from './helpers';

const fixture = Buffer.from(
  'name,url,username,password,notes\nPrivate,https://accounts.acme.test/private?token=URL_SECRET,USER_SECRET,PASS_SECRET,NOTE_SECRET\nOther,https://other.test,USER_SECRET,PASS_SECRET,NOTE_SECRET\n',
);

test('password CSV is explicit and local, has separate evidence, and runs only real checks', async ({
  page,
}, info) => {
  const requests: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (
      !r.url().startsWith('http://127.0.0.1:4173/') ||
      !['GET', 'HEAD'].includes(r.method()) ||
      r.postData() !== null
    )
      requests.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/overview');
  await page.getByRole('button', { name: 'View checks', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '0 of 13 checks run', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Review all checks', exact: true }).click();
  await page.getByRole('button', { name: 'Open saved logins', exact: true }).click();
  await expect(page.getByText(/This CSV contains readable passwords/)).toBeVisible();
  await page
    .getByLabel('Choose password CSV')
    .setInputFiles({ name: 'SECRET_FILENAME.csv', mimeType: 'text/csv', buffer: fixture });
  await expect(page.getByRole('button', { name: 'Add acme.test', exact: true })).toBeVisible();
  await expect(page.getByText('Found in your saved-login file', { exact: true })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Select acme.test', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(
    page.getByRole('button', { name: 'Select other.test', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText(/From your saved-login file. Not pre-selected/)).toHaveCount(2);
  await expect(
    page.getByRole('button', { name: 'Add these 0 companies to my map', exact: true }),
  ).toBeDisabled();
  await expect(page.getByText(/They sent mail to your address/)).toHaveCount(0);
  await expect(page.getByText(/Inference from your mail/)).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('password-import.png'), fullPage: true });
  await page.getByRole('button', { name: 'Add acme.test', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('password-review.png') });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const warning = page.getByRole('dialog', { name: 'Before you leave your import' });
  await expect(warning).toBeVisible();
  await expect(warning.getByText(/2 suggestions still need confirmation/)).toBeVisible();
  await expect(warning.getByRole('button', { name: 'Review saving options' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('import-exit-warning.png') });
  await warning.getByRole('button', { name: 'Keep reviewing' }).click();
  await page.getByRole('button', { name: 'Add acme.test', exact: true }).click();
  await page.getByRole('button', { name: 'Add other.test', exact: true }).click();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await continueImportNavigation(page);
  await expect(page.getByRole('button', { name: 'Open acme.test', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('password-map.png') });
  await page
    .getByRole('button', { name: 'Relationship legend', exact: true })
    .scrollIntoViewIfNeeded();
  await expect(page.getByText(/Import evidence attached/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('password-map-evidence.png') });
  await page.getByRole('button', { name: 'Open acme.test', exact: true }).click();
  await expect(page.getByTestId('holdings-table')).toContainText(
    'A saved login for this site exists in the file you provided.',
  );
  await expect(page.getByTestId('holdings-table')).not.toContainText('email address');
  await expect(page.getByTestId('policy-section')).not.toContainText('saved login');
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('password-company.png'), fullPage: true });
  await page.getByTestId('holdings-table').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('password-holdings.png') });
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'View checks', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '2 of 13 checks run', exact: true }),
  ).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('check-overview.png') });
  await page.getByTestId('check-summary').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('check-summary.png') });
  await page.getByRole('button', { name: 'Show 11 unrun checks', exact: true }).click();
  await page.getByRole('button', { name: 'Google Takeout', exact: true }).click();
  await expect(page.getByText('Not run', { exact: true })).toHaveCount(1);
  await expect(page.getByText(/Not performed by this app yet/)).toBeVisible();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'View checks', exact: true }).click();
  await expect(page.getByText('Not run', { exact: true })).toHaveCount(11);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('checks.png'), fullPage: true });
  const stored = await page.evaluate(() =>
    JSON.stringify({
      local: { ...localStorage },
      session: { ...sessionStorage },
      page: document.body.innerText,
    }),
  );
  expect(stored).not.toMatch(/USER_SECRET|PASS_SECRET|NOTE_SECRET|URL_SECRET|SECRET_FILENAME/);
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('old mail saving never includes password imports until the updated consent is accepted', async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'privacy-map:personal:v2',
      JSON.stringify({
        version: 2,
        remember: true,
        rememberImports: true,
        companyIds: [],
        progress: {},
        imports: {
          discovered: [],
          confirmed: {},
          importedOnlyIds: [],
          pending: [],
          rejectedDomains: [],
          summary: null,
        },
      }),
    ),
  );
  await page.goto('/import?source=passwords');
  await page
    .getByLabel('Choose password CSV')
    .setInputFiles({ name: 'test.csv', mimeType: 'text/csv', buffer: fixture });
  await page.getByRole('button', { name: 'Add acme.test', exact: true }).click();
  await page.getByRole('button', { name: 'Reject other.test', exact: true }).click();
  let saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'));
  expect(saved).not.toMatch(/acme.test|other.test|PASSWORD_MANAGER/);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Review saving options' }).click();
  await expect(page.getByText(/Your earlier consent saves mail imports only/)).toBeVisible();
  await page.getByRole('button', { name: 'Allow saving new import sources', exact: true }).click();
  saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'));
  expect(saved).toContain('PASSWORD_MANAGER');
  expect(saved).toContain('other.test');
  expect(saved).not.toMatch(/USER_SECRET|PASS_SECRET|NOTE_SECRET|URL_SECRET/);
  expect(JSON.parse(saved!).importConsentVersion).toBe(2);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('updated-saving.png'), fullPage: true });
  await page
    .getByRole('heading', { name: 'Save import details separately', exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('updated-consent.png') });
  await page.getByRole('button', { name: 'Stop saving import details', exact: true }).click();
  saved = await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'));
  expect(saved).not.toMatch(/acme.test|other.test|PASSWORD_MANAGER/);
});

test('unsupported password headers fail safely without running a check', async ({ page }) => {
  await page.goto('/import?source=passwords');
  await page.getByLabel('Choose password CSV').setInputFiles({
    name: 'test.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('username,password\nUSER_SECRET,PASS_SECRET'),
  });
  await expect(page.getByRole('alert')).toContainText('recognized URL column');
  await expect(
    page.getByRole('button', { name: 'Add these 0 companies to my map', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'View checks', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '0 of 13 checks run', exact: true }),
  ).toBeVisible();
});

test('browser back preserves the queue after the visible reload disclosure', async ({ page }) => {
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Import mail export', exact: true }).click();
  await page.getByRole('button', { name: 'Import saved logins', exact: true }).click();
  await page
    .getByLabel('Choose password CSV')
    .setInputFiles({ name: 'test.csv', mimeType: 'text/csv', buffer: fixture });
  await expect(page.getByRole('button', { name: 'Add acme.test', exact: true })).toBeVisible();
  await expect(page.getByTestId('import-continuity-note')).toContainText(
    'reloading or closing the tab loses them',
  );
  await page.goBack();
  await expect(
    page.getByRole('heading', { name: 'What the public record says', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Import mail export', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add acme.test', exact: true })).toBeVisible();
});
