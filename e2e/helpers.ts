import { expect, Page } from '@playwright/test';

export async function continueImportNavigation(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Before you leave your import' });
  if (await dialog.isVisible())
    await dialog.getByRole('button', { name: 'Continue for this session', exact: true }).click();
}

export async function noOverflow(page: Page) {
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
