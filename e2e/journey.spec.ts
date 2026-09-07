import { expect, Page, test } from '@playwright/test';

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  // ScrollView content must also fit its own viewport, not merely be clipped by the root.
  const overflows = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[role="button"], input, [aria-level="1"]')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1);
      })
      .map((el) => el.textContent),
  );
  expect(overflows).toEqual([]);
  const clippedGraphLabels = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[data-testid="graph-canvas"] [role="button"] > div',
      ),
    ]
      .filter((label) => label.scrollWidth > label.clientWidth + 1)
      .map((label) => label.textContent),
  );
  expect(clippedGraphLabels).toEqual([]);
}
async function nav(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name, exact: true })
    .click();
}
async function sampleLabel(page: Page) {
  await expect(page.getByText('Demo — fictional data', { exact: true }).first()).toBeVisible();
}

test('complete demo and personal journey without a backend or hidden requests', async ({
  page,
}, info) => {
  const errors: string[] = [];
  const externalRequests: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (!new URL(request.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/))
      externalRequests.push(request.url());
  });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Understand your digital footprint.' }),
  ).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('welcome.png') });
  await page.getByRole('button', { name: 'Explore demo', exact: true }).click();
  await sampleLabel(page);
  await expect(page.getByText('SAMPLE PRIVACY SCORE', { exact: true })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('overview.png') });
  await page.getByRole('button', { name: 'How this sample is calculated' }).click();
  await expect(page.getByRole('dialog', { name: 'Sample score calculation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'How this sample is calculated' })).toBeFocused();
  await page.getByRole('button', { name: 'View AI Privacy', exact: true }).click();
  await sampleLabel(page);
  await expect(page.getByText('Inconclusive', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View evidence', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Evidence' })).toBeVisible();
  await sampleLabel(page);
  await page.getByRole('button', { name: 'Read local sample source' }).click();
  await expect(page.getByText('Local fictional source', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close panel' }).click();
  await nav(page, 'Map');
  await sampleLabel(page);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('map.png') });
  await page.getByTestId('graph-canvas').screenshot({ path: info.outputPath('graph.png') });
  const canvas = await page.getByTestId('graph-canvas').boundingBox();
  const originalTransform = await page.getByTestId('graph-scene').getAttribute('style');
  await page.mouse.move(canvas!.x + canvas!.width / 2, canvas!.y + 20);
  await page.mouse.down();
  await page.mouse.move(canvas!.x + canvas!.width / 2 + 35, canvas!.y + 55, { steps: 8 });
  await page.mouse.up();
  expect(await page.getByTestId('graph-scene').getAttribute('style')).not.toBe(originalTransform);
  await page.getByRole('button', { name: 'Fit to view', exact: true }).click();
  expect(await page.getByTestId('graph-scene').getAttribute('style')).toBe(originalTransform);
  await page.getByRole('button', { name: 'Email', exact: true }).click();
  await page.getByRole('button', { name: 'Postleaf Mail', exact: true }).click();
  await expect(page.getByText('Focused company', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.getByText('120%', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fit to view', exact: true }).click();
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View relationship: Postleaf Mail', exact: true }).click();
  await expect(page.getByText('USER SPECIFIC', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open company details' }).click();
  await sampleLabel(page);
  await expect(page.getByRole('heading', { name: 'What its policy says' })).toBeVisible();
  await page.getByRole('button', { name: 'View evidence', exact: true }).first().click();
  await sampleLabel(page);
  await expect(page.getByText('GENERAL POLICY', { exact: true })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('evidence.png') });
  await page.keyboard.press('Escape');
  await nav(page, 'Actions');
  await sampleLabel(page);
  await page.getByRole('button', { name: 'Open instructions', exact: true }).first().click();
  await sampleLabel(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Mark done', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText('Marked done by you', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reopen task', exact: true }).click();
  await expect(page.getByText('No tasks in this view', { exact: true })).toBeVisible();
  await nav(page, 'Map');
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Companies & relationships' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await sampleLabel(page);
  await page.getByRole('button', { name: 'Switch to personal', exact: true }).click();
  await expect(page.getByText('Personal workspace', { exact: true })).toBeVisible();
  await expect(page.getByText('Not assessed', { exact: true })).toBeVisible();
  await expect(page.getByText('SAMPLE PRIVACY SCORE', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Demo — fictional data', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'View AI Privacy', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'AI exposure has not been checked' }),
  ).toBeVisible();
  await nav(page, 'Map');
  await page.getByRole('button', { name: 'Add or remove companies', exact: true }).click();
  await page.getByRole('button', { name: 'Add Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'Add Proton Mail', exact: true }).click();
  await expect(page.getByRole('heading', { name: '2 selected', exact: true })).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: 'View my map', exact: true }).click();
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Data brokers', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open Gmail', exact: true }).click();
  await expect(page.getByText('Added by you', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View evidence', exact: true }).first().click();
  await expect(page.getByText('OFFICIAL POLICY', { exact: true })).toBeVisible();
  await expect(page.getByText('Demo — fictional data', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await nav(page, 'Map');
  await page.getByRole('button', { name: 'Open Proton Mail', exact: true }).click();
  await page.getByRole('button', { name: 'Remove Proton Mail from workspace' }).click();
  await page.getByRole('button', { name: 'Remove company', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open Proton Mail', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open Gmail', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v1'))).toBeNull();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Remember on this device', exact: true }).click();
  await expect(page.getByText('Remembering personal workspace', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Remembering personal workspace', { exact: true })).toBeVisible();
  await nav(page, 'Map');
  await expect(page.getByRole('button', { name: 'Open Gmail', exact: true })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('unrelated-test', 'preserved'));
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Clear all app data', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Remembering personal workspace', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear all app data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm clear all app data', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Understand your digital footprint.' }),
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v1'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('unrelated-test'))).toBe('preserved');
  await page.reload();
  await page.getByRole('button', { name: 'Add my companies', exact: true }).click();
  await expect(page.getByRole('heading', { name: '0 selected', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  expect(externalRequests).toEqual([]);
});

test('keyboard, empty and unknown-source states, long labels, and storage failures', async ({
  page,
}, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore demo', exact: true }).focus();
  await page.keyboard.press('Enter');
  await sampleLabel(page);
  await nav(page, 'Map');
  await page.getByRole('textbox', { name: 'Search companies' }).fill('Weekend');
  await noOverflow(page);
  await page.getByTestId('graph-canvas').screenshot({ path: info.outputPath('long-name.png') });
  await page.getByRole('textbox', { name: 'Search companies' }).fill('no match');
  await expect(page.getByRole('heading', { name: 'No matching companies' })).toBeVisible();
  await page.getByRole('button', { name: 'Relationship legend' }).click();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(
      true,
    );
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Relationship legend' })).toBeFocused();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Switch to personal' }).click();
  await nav(page, 'Map');
  await page.getByRole('button', { name: 'Add or remove companies' }).click();
  await page.getByRole('button', { name: 'Add Outlook', exact: true }).click();
  await page.getByRole('button', { name: 'View my map' }).click();
  await page.getByRole('button', { name: 'Open Outlook', exact: true }).click();
  await expect(page.getByText('Unknown', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View evidence', exact: true }).first().click();
  await expect(
    page.getByText('No reviewed external source is available.', { exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage unavailable', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Remember on this device', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Could not save');
  await expect(page.getByText('Session only by default', { exact: true })).toBeVisible();
});

test('official links use their reviewed destinations and opening does not complete a task', async ({
  page,
  context,
}) => {
  // Intercept external navigation to inspect the destination without contacting a real service.
  await context.route(/^https:\/\//, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<title>Reviewed destination test</title>',
    }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Add my companies' }).click();
  await page.getByRole('button', { name: 'Add Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'View my map' }).click();
  await page.getByRole('button', { name: 'Open Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'View evidence', exact: true }).first().click();
  const sourcePopup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Open official source ↗', exact: true }).click();
  const source = await sourcePopup;
  await source.waitForLoadState();
  expect(source.url()).toBe('https://policies.google.com/privacy?hl=en-US');
  await source.close();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open instructions', exact: true }).click();
  const controlPopup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Open official privacy control ↗', exact: true }).click();
  const control = await controlPopup;
  await control.waitForLoadState();
  expect(control.url()).toBe('https://myaccount.google.com/data-and-privacy');
  await control.close();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Opening requested — not verified', { exact: true })).toBeVisible();
  await expect(page.getByText('Marked done by you', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo opening request' }).click();
  await expect(page.getByText('Not started', { exact: true })).toBeVisible();
});

test('browser back into setup in demo cannot edit the personal workspace', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add my companies' }).click();
  await page.getByRole('button', { name: 'Add Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'Add Spotify', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Switch to demo', exact: true }).click();
  await page.goBack();
  await expect(page).toHaveURL(/\/setup$/);
  await sampleLabel(page);
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Search companies' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Switch to personal setup' }).click();
  await expect(page.getByRole('heading', { name: '2 selected' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Gmail', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Spotify', exact: true })).toBeVisible();
});

test('controls announce active states and sparse maps have visible relationships', async ({
  page,
}, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add my companies' }).click();
  await expect(page.getByRole('button', { name: 'View my map' })).toBeDisabled();
  const search = page.getByRole('textbox', { name: 'Search companies' });
  const labelId = await search.getAttribute('aria-labelledby');
  expect(await page.locator(`[id="${labelId}"]`).textContent()).toBe('Search companies');
  for (const [index, company] of ['Gmail', 'Proton Mail', 'Spotify'].entries()) {
    await page.getByRole('button', { name: `Add ${company}`, exact: true }).click();
    await expect(
      page.getByRole('button', { name: `${company} selected`, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'View my map' }).click();
    await expect(
      page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('button', { name: 'Map', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Map view', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'List view', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect
      .poll(async () => (await page.getByTestId('graph-canvas').boundingBox())!.height)
      .toBeLessThanOrEqual(340);
    const subject = (await page.getByTestId('graph-subject').boundingBox())!;
    for (const node of await page.locator('[data-testid^="graph-node-"]').all()) {
      const box = (await node.boundingBox())!;
      const gap =
        box.x < subject.x ? subject.x - (box.x + box.width) : box.x - (subject.x + subject.width);
      expect(gap).toBeGreaterThanOrEqual(24);
    }
    await noOverflow(page);
    await page
      .getByTestId('graph-canvas')
      .screenshot({ path: info.outputPath(`personal-${index + 1}.png`) });
    if (index < 2) await page.getByRole('button', { name: 'Add or remove companies' }).click();
  }
  await page.getByRole('button', { name: 'Email', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Email', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Switch to personal', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Switch to demo', exact: true }).click();
  await nav(page, 'Map');
  await expect(page.getByRole('heading', { name: 'A sample footprint, connected.' })).toBeVisible();
  await expect(
    page.getByText(/Grouped into .* because more than 10 companies match/),
  ).toBeVisible();
});

test('saved tabs synchronize selections and cannot resurrect cleared storage', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add my companies' }).click();
  await page.getByRole('button', { name: 'Add Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Remember on this device', exact: true }).click();
  const second = await context.newPage();
  await second.goto('/settings');
  await expect(second.getByText('Remembering personal workspace', { exact: true })).toBeVisible();
  await second.getByRole('button', { name: 'Switch to demo', exact: true }).click();
  await nav(page, 'Map');
  await page.getByRole('button', { name: 'Add or remove companies' }).click();
  await page.getByRole('button', { name: 'Add Spotify', exact: true }).click();
  await expect(second.getByRole('alert')).toContainText('updated from another tab');
  await sampleLabel(second);
  await second.getByRole('button', { name: 'Settings', exact: true }).click();
  await second.getByRole('button', { name: 'Switch to personal', exact: true }).click();
  await nav(second, 'Map');
  await expect(second.getByRole('button', { name: 'Open Spotify', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Clear all app data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm clear all app data' }).click();
  await expect(second.getByRole('alert')).toContainText('removed in another tab');
  await second.getByRole('button', { name: 'Add or remove companies' }).click();
  await second.getByRole('button', { name: 'Add Proton Mail', exact: true }).click();
  expect(await second.evaluate(() => localStorage.getItem('privacy-map:personal:v1'))).toBeNull();
  await second.reload();
  await expect(second.getByRole('heading', { name: '0 selected' })).toBeVisible();
  await second.close();
});

test('a suppressed external navigation records a request, never a verified opening', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add my companies' }).click();
  await page.getByRole('button', { name: 'Add Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'View my map' }).click();
  await page.getByRole('button', { name: 'Open Gmail', exact: true }).click();
  await page.getByRole('button', { name: 'Open instructions', exact: true }).click();
  await page.evaluate(() => {
    HTMLAnchorElement.prototype.click = () => {};
  });
  await page.getByRole('button', { name: 'Open official privacy control ↗' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Opening requested — not verified', { exact: true })).toBeVisible();
  await expect(page.getByText('Opened', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Marked done by you', { exact: true })).toHaveCount(0);
});
