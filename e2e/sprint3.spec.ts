import { expect, Page, test } from '@playwright/test';
import { continueImportNavigation, noOverflow } from './helpers';
import { fakeGoogle } from './gmail-fixture';

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
function watchLocal(page: Page) {
  const requests: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (
      new URL(r.url()).origin !== 'http://127.0.0.1:4173' ||
      !['GET', 'HEAD'].includes(r.method()) ||
      r.postData()
    )
      requests.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return { requests, errors };
}
async function seed(page: Page, companyIds: string[] = [], version?: number) {
  await page.goto('/overview');
  await page.evaluate(
    ({ companyIds, version }) =>
      localStorage.setItem(
        'privacy-map:personal:v2',
        JSON.stringify({
          version: 2,
          remember: true,
          rememberImports: !!version,
          ...(version ? { importConsentVersion: version } : {}),
          companyIds,
          progress: {},
        }),
      ),
    { companyIds, version },
  );
  await page.reload();
}

test('guided checks use only structured self-reports, skip stays unrun, and no account is inspected', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  await page.goto('/checks');
  await btn(page, 'Review advertising profile').click();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(btn(page, 'Record my answer')).toBeDisabled();
  await page.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () {
      (window as unknown as { openedSettings: unknown }).openedSettings = {
        url: this.href,
        target: this.target,
        rel: this.rel,
        policy: this.referrerPolicy,
      };
    };
  });
  await btn(page, 'Open account settings ↗').click();
  expect(
    await page.evaluate(() => (window as unknown as { openedSettings: unknown }).openedSettings),
  ).toEqual({
    url: 'https://myadcenter.google.com/',
    target: '_blank',
    rel: 'noopener noreferrer',
    policy: 'no-referrer',
  });
  await expect(page.getByText(/0 of 3 steps reported/)).toBeVisible();
  await btn(page, 'Skip this step').click();
  await expect(
    page.getByRole('heading', { name: 'Step 2: Meta activity from other businesses' }),
  ).toBeVisible();
  await btn(page, 'Couldn’t find it').click();
  await btn(page, 'Record my answer').click();
  await expect(page.getByText(/This check stays Not run/)).toBeVisible();
  await noOverflow(page);
  await btn(page, 'Record my answer').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('audit-meta.png') });
  await btn(page, 'Next step').click();
  await btn(page, '1–5').click();
  await btn(page, 'Record my answer').click();
  await expect(page.getByText('Reported by you · 1–5', { exact: true })).toBeVisible();
  await btn(page, 'View self-reported evidence').click();
  await expect(page.getByRole('dialog')).toContainText('USER REPORTED');
  await expect(page.getByRole('dialog')).toContainText('USER SPECIFIC');
  await expect(page.getByRole('dialog')).toContainText('You reported');
  await page.screenshot({ path: info.outputPath('audit-evidence.png') });
  await page.getByRole('dialog').getByRole('button', { name: 'Close panel', exact: true }).click();
  await btn(page, '3. Google connected permissions').scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('audit-grants.png') });
  await btn(page, '1. Google advertising profile').click();
  await btn(page, 'Yes').click();
  await btn(page, 'Record my answer').click();
  await btn(page, 'Open account settings ↗').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('audit-ads.png') });
  await btn(page, 'Back to checks').click();
  await expect(page.getByText('Not run', { exact: true })).toHaveCount(11);
  await expect(page.getByText(/Reported by you ·/)).toHaveCount(2);
  await btn(page, 'Review advertising profile').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('checks-reported.png') });
  await btn(page, 'Overview').click();
  await expect(page.getByTestId('check-summary')).toContainText('0 of 13 checks run');
  await expect(page.getByTestId('check-summary')).toContainText('2 separately self-reported');
  await page.getByTestId('check-summary').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('audit-overview.png') });
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).toBeNull();
  await page.reload();
  await expect(page.getByText(/separately self-reported/)).toHaveCount(0);
  expect(log).toEqual({ requests: [], errors: [] });
});

test('audit persistence requires renewed scope and removal clears the saved reports', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  await seed(page, [], 2);
  await btn(page, 'Review all checks').click();
  await btn(page, 'Review advertising profile').click();
  await btn(page, 'No').click();
  await btn(page, 'Record my answer').click();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).not.toContain(
    'AD_PROFILE',
  );
  await btn(page, 'Review saving choices').click();
  await btn(page, 'Allow saving self-audit answers').click();
  const saved = JSON.parse(
    (await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2')))!,
  );
  expect(saved.importConsentVersion).toBe(3);
  expect(saved.auditReports).toEqual([
    { kind: 'AD_PROFILE', answer: 'NO', reportedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) },
  ]);
  await page
    .getByRole('heading', { name: 'Save import details separately', exact: true })
    .scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('audit-saving.png') });
  await page.reload();
  await btn(page, 'Overview').click();
  await expect(page.getByTestId('check-summary')).toContainText('1 separately self-reported');
  await btn(page, 'Review all checks').click();
  await btn(page, 'Review advertising profile').click();
  await expect(page.getByText('Reported by you · No', { exact: true })).toBeVisible();
  await btn(page, 'Remove this answer').click();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).not.toContain(
    'AD_PROFILE',
  );
  await btn(page, 'Settings').click();
  await btn(page, 'Stop saving import details').click();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).not.toContain(
    'auditReports',
  );
  expect(log).toEqual({ requests: [], errors: [] });
});

test('ownership and public website requests stay separate from weighted personal evidence', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  await seed(page, ['gmail', 'outlook', 'linkedin', 'spotify']);
  await btn(page, 'Import mail export').click();
  await btn(page, 'Import saved logins').click();
  await page.getByLabel('Choose password CSV').setInputFiles({
    name: 'synthetic.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'url,username,password\nhttps://ballotpedia.org,PRIVATE_USER,PRIVATE_PASSWORD',
    ),
  });
  await btn(page, 'Add ballotpedia.org').click();
  await btn(page, 'Map').click();
  await continueImportNavigation(page);
  await expect(page.getByRole('group', { name: 'Map grouping', exact: true })).toBeVisible();
  const graph = page.getByTestId('graph-canvas');
  await graph.scrollIntoViewIfNeeded();
  await expect(graph.locator('line[stroke-width="2.4"][stroke-dasharray]')).toHaveCount(1);
  await expect(graph.locator('line[stroke-width="1.4"]')).toHaveCount(4);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('weighted-map.png') });
  await expect(page.getByText(/1 inferred holding · 1 Likely · 0 Possible/)).toBeVisible();
  await btn(page, 'Relationship legend').click();
  await expect(page.getByRole('dialog')).toContainText('not greater certainty');
  await page.screenshot({ path: info.outputPath('weighted-legend.png') });
  await page.getByRole('dialog').getByRole('button', { name: 'Close panel', exact: true }).click();
  await btn(page, 'Category').click();
  await expect(page.getByRole('group', { name: 'Group by possible holdings' })).toHaveCount(0);
  await btn(page, 'Ownership').click();
  const owners = page.getByTestId('ownership-groups');
  await expect(owners).toContainText('Gmail ══ is owned by ══ Google');
  await expect(owners).toContainText('LinkedIn ══ is owned by ══ Microsoft');
  await expect(owners).toContainText('Owner not reviewed');
  await expect(owners).toContainText('No reviewed ownership claim for ballotpedia.org');
  await expect(graph).toHaveCount(0);
  await owners.scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('ownership-map.png') });
  await btn(page, 'Inspect ownership for LinkedIn').click();
  await expect(page.getByTestId('ownership-line')).toContainText('LinkedIn is owned by Microsoft');
  await page.getByTestId('ownership-line').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('ownership-company.png') });
  await btn(page, 'Back to companies').click();
  await btn(page, 'Open ballotpedia.org').click();
  await expect(page.getByTestId('ownership-line')).toContainText('Owner not reviewed');
  await btn(page, 'Explore public website requests').click();
  const web = page.getByTestId('website-trackers');
  await expect(web).toContainText('not your browsing or account data');
  await expect(web).toContainText('CC BY-NC-SA');
  await expect(page.getByTestId('website-request-graph')).toContainText('google-analytics.com');
  await expect(page.getByTestId('website-request-graph')).toContainText('loads requests to');
  await web.scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('website-requests.png') });
  await page
    .getByTestId('website-request-graph')
    .locator(':scope > div')
    .first()
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('website-edges.png') });
  await expect(page.getByTestId('policy-section')).not.toContainText('google-analytics.com');
  expect(await page.locator('body').innerText()).not.toMatch(/PRIVATE_USER|PRIVATE_PASSWORD/);
  expect(log).toEqual({ requests: [], errors: [] });
});

test('Gmail keyboard focus follows removed controls without stealing focus from elsewhere', async ({
  page,
}, info) => {
  await fakeGoogle(page, 'late');
  await page.goto('/import?source=gmail');
  const status = page.getByRole('status', { name: 'Gmail connection status' });
  await expect(status).toHaveCount(1); // Live region exists before its first message.
  await page
    .getByLabel('Google OAuth web client ID')
    .fill('123456-test.apps.googleusercontent.com');
  await btn(page, 'Connect Gmail').focus();
  await page.keyboard.press('Enter');
  await expect(btn(page, 'Choose Google account')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(btn(page, 'Cancel Google sign-in')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(btn(page, 'Choose Google account')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.evaluate(() =>
    (window as unknown as { testFinishGoogle: () => void }).testFinishGoogle(),
  );
  await expect(btn(page, 'Read Gmail headers')).toBeFocused();
  const pending: (() => Promise<void>)[] = [];
  await page.route('https://gmail.googleapis.com/**', (r) => {
    pending.push(() => r.fulfill({ json: { messages: [] } }).catch(() => {}));
  });
  await page.keyboard.press('Enter');
  await expect(btn(page, 'Cancel Gmail read')).toBeFocused();
  await page.screenshot({ path: info.outputPath('gmail-focused.png') });
  await page.keyboard.press('Enter');
  await expect(btn(page, 'Read Gmail headers')).toBeFocused();
  await page.keyboard.press('Enter');
  await btn(page, 'Overview').focus();
  for (const resolve of pending) await resolve();
  await expect(btn(page, 'Read Gmail headers')).toBeVisible();
  await expect(btn(page, 'Overview')).toBeFocused();
});
