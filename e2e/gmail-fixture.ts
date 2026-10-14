import { expect, Page } from '@playwright/test';
const script = 'https://accounts.google.com/gsi/client';
const api = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
const clientId = '123456-test.apps.googleusercontent.com';
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

export async function fakeGoogle(
  page: Page,
  result: 'success' | 'denied' | 'popup' | 'late' = 'success',
  revoke = true,
) {
  // All Google behavior in this suite is intercepted. No real credentials or mail are used.
  await page.route(script, (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
    window.google = { accounts: { oauth2: {
      initTokenClient(config) {
        window.testRequestedGoogleScope = config.scope;
        window.testIncludeGranted = config.include_granted_scopes;
        return { requestAccessToken() {
          ${result === 'popup' ? `config.error_callback({ type: 'popup_closed' });` : result === 'denied' ? `config.callback({ error: 'access_denied', error_description: 'PRIVATE_AUTH_ERROR' });` : result === 'late' ? 'window.testFinishGoogle = () => config.callback({ access_token: "FAKE_TEST_TOKEN", token_type: "Bearer", expires_in: 3600, scope: config.scope });' : 'config.callback({ access_token: "FAKE_TEST_TOKEN", token_type: "Bearer", expires_in: 3600, scope: config.scope });'}
        }};
      }, revoke(token, callback) { window.testRevokedToken = token; callback({ successful: ${revoke} }); }
    }}};
  `,
    }),
  );
}
export async function start(page: Page) {
  await page.goto('/import?source=gmail');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.getByLabel('Google OAuth web client ID').fill(clientId);
  await btn(page, 'Connect Gmail').click();
  await btn(page, 'Choose Google account').click();
}
export async function fakeMail(page: Page, status = 200) {
  await page.route(`${api}**`, (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    expect(route.request().headers().authorization).toBe('Bearer FAKE_TEST_TOKEN');
    expect(route.request().postData()).toBeNull();
    expect(url.searchParams.has('q')).toBe(false);
    expect(url.href).not.toContain('FAKE_TEST_TOKEN');
    if (status !== 200)
      return route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ error: { message: 'PRIVATE_API_ERROR' } }),
      });
    const id = url.pathname.split('/').at(-1)!;
    if (id === 'messages') {
      expect(url.searchParams.get('fields')).toBe('messages(id),nextPageToken');
      return route.fulfill({ json: { messages: [{ id: 'msgOne' }, { id: 'msgTwo' }] } });
    }
    expect(url.searchParams.get('format')).toBe('metadata');
    expect(url.searchParams.getAll('metadataHeaders')).toEqual(['From', 'Subject']);
    expect(url.searchParams.get('fields')).toBe('id,payload(headers(name,value))');
    return route.fulfill({
      json: {
        id,
        payload: {
          headers: [
            {
              name: 'From',
              value: `PRIVATE_ADDRESS@${id === 'msgOne' ? 'acme.test' : 'spotify.com'}`,
            },
            { name: 'Subject', value: '[PRIVATE_SUBJECT] Password reset' },
          ],
        },
      },
    });
  });
}
