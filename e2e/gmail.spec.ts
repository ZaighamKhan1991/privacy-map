import { continueImportNavigation } from './helpers';
import { expect, Page, test } from '@playwright/test';
import { fakeGoogle, fakeMail, start } from './gmail-fixture';
const script = 'https://accounts.google.com/gsi/client';
const api = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
const scope = 'https://www.googleapis.com/auth/gmail.metadata';
const clientId = '123456-test.apps.googleusercontent.com';
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('Gmail connects only on request, reads minimal headers, and keeps evidence and storage honest', async ({
  page,
}, info) => {
  const requests: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  page.on('pageerror', (e) => errors.push(e.message));
  await fakeGoogle(page);
  await fakeMail(page);
  await page.goto('/import?source=gmail');
  expect(requests.filter((url) => !url.startsWith('http://127.0.0.1:4173/'))).toEqual([]);
  // Test missing configuration even when the developer has a local public client ID.
  await page.getByLabel('Google OAuth web client ID').fill('');
  await expect(btn(page, 'Connect Gmail')).toBeDisabled();
  await page.getByLabel('Google OAuth web client ID').fill(clientId);
  await btn(page, 'Connect Gmail').click();
  await expect(btn(page, 'Choose Google account')).toBeVisible();
  await btn(page, 'Change Google connection setup').click();
  await expect(page.getByLabel('Google OAuth web client ID')).toHaveValue(clientId);
  await page.screenshot({ path: info.outputPath('gmail-setup.png'), fullPage: true });
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('button,input')].some((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1);
      }),
    ),
  ).toBe(false);
  await btn(page, 'Connect Gmail').click();
  expect(requests.filter((url) => url.startsWith(api))).toEqual([]);
  await btn(page, 'Choose Google account').click();
  expect(
    await page.evaluate(
      () => (window as unknown as { testRequestedGoogleScope: string }).testRequestedGoogleScope,
    ),
  ).toBe(scope);
  expect(
    await page.evaluate(
      () => (window as unknown as { testIncludeGranted: boolean }).testIncludeGranted,
    ),
  ).toBe(false);
  expect(requests.filter((url) => url.startsWith(api))).toEqual([]);
  await btn(page, 'Read Gmail headers').click();
  await expect(btn(page, 'Add acme.test')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).toBeNull();
  await btn(page, 'Add acme.test').click();
  await btn(page, 'Reject spotify.com').click();
  await btn(page, 'Disconnect and revoke Google access').click();
  await expect(page.getByText(/Google confirmed access was revoked/)).toBeVisible();
  await btn(page, 'View my map').click();
  await continueImportNavigation(page);
  await expect(btn(page, 'Open acme.test')).toBeVisible();
  await expect(btn(page, 'Open Spotify')).toHaveCount(0);
  await btn(page, 'View import evidence: acme.test').click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByText('Found through your Gmail connection', { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByText('No supporting excerpt available.', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Found in your own export', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('gmail-evidence.png') });
  await btn(page, 'Close panel').click();
  await btn(page, 'Settings').click();
  await continueImportNavigation(page);
  await btn(page, 'Remember on this device').click();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).not.toContain(
    'acme.test',
  );
  await btn(page, 'Save confirmed import details on this device').click();
  const saved = await page.evaluate(() =>
    JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }),
  );
  expect(saved).toContain('acme.test');
  expect(saved).toContain('GMAIL');
  for (const secret of [
    'FAKE_TEST_TOKEN',
    'PRIVATE_ADDRESS',
    'PRIVATE_SUBJECT',
    'msgOne',
    'msgTwo',
  ])
    expect(saved).not.toContain(secret);
  await page.reload();
  await btn(page, 'Connect Gmail').click();
  await expect(btn(page, 'Read Gmail headers')).toHaveCount(0);
  expect(
    requests.filter(
      (url) => !url.startsWith('http://127.0.0.1:4173/') && url !== script && !url.startsWith(api),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test('Google denial, popup cancellation and revoked tokens fail visibly without candidates', async ({
  page,
}) => {
  await fakeGoogle(page, 'denied');
  await start(page);
  await expect(page.getByText(/permission was not granted/)).toBeVisible();
  await expect(page.getByText('PRIVATE_AUTH_ERROR')).toHaveCount(0);
  await expect(btn(page, 'Read Gmail headers')).toHaveCount(0);
  await btn(page, 'Change Google connection setup').click();
  await expect(page.getByLabel('Google OAuth web client ID')).toBeVisible();
  await page.unroute(script);
  await fakeGoogle(page, 'popup');
  await start(page);
  await expect(page.getByText(/sign-in was closed/)).toBeVisible();
  await page.unroute(script);
  await fakeGoogle(page);
  await fakeMail(page, 401);
  await start(page);
  await btn(page, 'Read Gmail headers').click();
  await expect(page.getByText(/access expired or was revoked/)).toBeVisible();
  await expect(btn(page, 'Choose Google account')).toBeVisible();
  await expect(btn(page, 'Add acme.test')).toHaveCount(0);
  await expect(page.getByText('PRIVATE_API_ERROR')).toHaveCount(0);
});

test('cancelled authorization cannot start a late read, and demo never connects', async ({
  page,
}) => {
  await fakeGoogle(page, 'late');
  await start(page);
  await btn(page, 'Cancel Google sign-in').click();
  await page.evaluate(() =>
    (window as unknown as { testFinishGoogle: () => void }).testFinishGoogle(),
  );
  await expect(btn(page, 'Read Gmail headers')).toHaveCount(0);
  await btn(page, 'Settings').click();
  await continueImportNavigation(page);
  await btn(page, 'Switch to demo').click();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByLabel('Google OAuth web client ID')).toHaveCount(0);
  await expect(btn(page, 'Connect Gmail')).toHaveCount(0);
});

test('revocation failures keep their uncertainty visible', async ({ page }) => {
  await fakeGoogle(page, 'success', false);
  await start(page);
  await btn(page, 'Disconnect and revoke Google access').click();
  await expect(page.getByText(/revocation was not confirmed/)).toBeVisible();
  await expect(btn(page, 'Read Gmail headers')).toHaveCount(0);
  await expect(btn(page, 'Manage Google account permissions ↗')).toBeVisible();
});

test('cancelling or forgetting a pending Gmail read prevents late suggestions', async ({
  page,
}) => {
  await fakeGoogle(page);
  const pending: (() => Promise<void>)[] = [];
  await page.route(`${api}**`, (route) => {
    pending.push(() => route.fulfill({ json: { messages: [] } }).catch(() => {}));
  });
  await start(page);
  await btn(page, 'Read Gmail headers').click();
  await expect(page.getByRole('progressbar', { name: 'Gmail reading progress' })).toBeVisible();
  await expect(btn(page, 'All mail')).toBeDisabled();
  await btn(page, 'Cancel Gmail read').click();
  await expect(page.getByText(/Reading cancelled/)).toBeVisible();
  await btn(page, 'Read Gmail headers').click();
  await btn(page, 'Forget this import').click();
  await expect(btn(page, 'Read Gmail headers')).toBeVisible();
  for (const resolve of pending) await resolve();
  await expect(page.getByRole('heading', { name: 'What was read', exact: true })).toHaveCount(0);
  await expect(btn(page, 'Add acme.test')).toHaveCount(0);
});
