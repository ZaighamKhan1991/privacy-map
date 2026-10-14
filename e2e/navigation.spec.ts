import { expect, test, Page } from '@playwright/test';
import { fakeGoogle, fakeMail, start } from './gmail-fixture';
import { continueImportNavigation } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const scenarios = [
  { row: 'A', save: false, action: 'nav' },
  { row: 'B', save: false, action: 'reload' },
  { row: 'C', save: true, action: 'nav' },
  { row: 'D', save: true, action: 'reload' },
  ...[false, true].flatMap((save) => [
    { row: 'E', save, action: 'pending' },
    { row: 'F', save, action: 'some' },
    { row: 'G', save, action: 'source' },
    { row: 'H', save, action: 'mode' },
  ]),
];

for (const scenario of scenarios) {
  test(`Gmail navigation matrix ${scenario.row}: save imports ${scenario.save}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('dialog', (dialog) => {
      void dialog.accept();
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await fakeGoogle(page);
    await fakeMail(page);
    await page.goto('/settings');
    await button(page, 'Remember on this device').click();
    if (scenario.save) await button(page, 'Save confirmed import details on this device').click();
    await start(page);
    await button(page, 'Read Gmail headers').click();
    await expect(button(page, 'Add acme.test')).toBeVisible();
    const confirmed = scenario.action === 'pending' ? 0 : scenario.action === 'some' ? 1 : 2;
    if (confirmed) await button(page, 'Add acme.test').click();
    if (confirmed === 2) await button(page, 'Add spotify.com').click();
    await expect(button(page, 'Read Gmail headers')).toBeVisible();

    if (scenario.action === 'reload') {
      await page.reload();
    } else if (scenario.action === 'source') {
      await page.getByRole('button', { name: 'Use a mail file', exact: true }).click();
      await expect(
        page.getByRole('dialog', { name: 'Before you leave your import' }),
      ).toBeVisible();
      await continueImportNavigation(page);
      await page.getByRole('button', { name: 'Read from Gmail', exact: true }).click();
      await continueImportNavigation(page);
    } else if (scenario.action === 'mode') {
      await button(page, 'Settings').click();
      await continueImportNavigation(page);
      await button(page, 'Switch to demo').click();
      await button(page, 'Settings').click();
      await button(page, 'Switch to personal').click();
    } else {
      await button(page, 'Map').click();
      await expect(
        page.getByRole('dialog', { name: 'Before you leave your import' }),
      ).toBeVisible();
      await continueImportNavigation(page);
      await button(page, 'Overview').click();
    }
    await button(page, 'Map').click();
    await continueImportNavigation(page);
    const expected = scenario.action === 'reload' && !scenario.save ? 0 : confirmed;
    await expect(button(page, 'Open acme.test')).toHaveCount(expected ? 1 : 0);
    await expect(button(page, 'Open Spotify')).toHaveCount(expected === 2 ? 1 : 0);
    await button(page, 'Import mail export').click();
    await button(page, 'Advanced').click();
    await page.getByRole('button', { name: 'Read from Gmail', exact: true }).click();
    await continueImportNavigation(page);
    const pending = scenario.action === 'reload' ? 0 : 2 - confirmed;
    await expect(page.getByRole('button', { name: /^Add (acme.test|spotify.com)$/ })).toHaveCount(
      pending,
    );
    await expect(button(page, 'Read Gmail headers')).toHaveCount(0);
    await expect(button(page, 'Connect Gmail')).toBeVisible();
    expect(errors).toEqual([]);
    await expect(page.getByRole('alert')).toHaveCount(0);
    console.log(
      JSON.stringify({
        matrix: scenario.row,
        rememberImports: scenario.save,
        confirmed: expected,
        pending,
        gmailConnected: false,
      }),
    );
  });
}
