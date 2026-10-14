import { expect, Page, test } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { continueImportNavigation, noOverflow } from './helpers';
import { reportedMarketing } from '../tests/fixtures/subjects';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const input = (page: Page) =>
  page.getByLabel('Choose your mail file (MBOX, with or without an extension)');
const message = (domain: string, subject = 'Your receipt for FableNest', thunderbird = false) =>
  `${thunderbird ? 'From - Mon Sep 08 12:00:00 2025' : 'From export@example.test Tue Sep  8 12:00:00 2026'}\nFrom: synthetic@${domain}\nSubject: ${subject}\n\nSynthetic body\n\n`;
const pick = (page: Page, content: string | Buffer, name = 'Inbox') =>
  input(page).setInputFiles({
    name,
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(content),
  });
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

test('extensionless Thunderbird and Apple mail reach review; ZIP and plain text do not replace it', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  await page.goto('/import');
  await expect(input(page)).not.toHaveAttribute('accept');
  await pick(page, message('cloudacorn.test', undefined, true));
  await expect(button(page, 'Add cloudacorn.test')).toBeVisible();
  await pick(page, message('fablenest.test'), 'mbox');
  await expect(button(page, 'Add fablenest.test')).toBeVisible();
  await expect(button(page, 'Add cloudacorn.test')).toHaveCount(0);
  await pick(page, Buffer.from([80, 75, 3, 4, 0]), 'renamed.mbox');
  await expect(page.getByText(/ZIP archives/)).toBeVisible();
  await expect(button(page, 'Add fablenest.test')).toBeVisible();
  await pick(page, 'Just a synthetic text file', 'notes.txt');
  await expect(page.getByText(/Choose a single MBOX mail file/)).toBeVisible();
  await expect(button(page, 'Add fablenest.test')).toBeVisible();
  await noOverflow(page);
  await input(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('precision-import.png') });
  expect(log).toEqual({ requests: [], errors: [] });
});

test('one removed domain becomes eligible only on the next import and other decisions remain', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  const fixture = message('cloudacorn.test') + message('keep.test');
  await page.goto('/import');
  await pick(page, fixture);
  await button(page, 'Reject keep.test').click();
  await button(page, 'Add cloudacorn.test').click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'Open cloudacorn.test').click();
  await button(page, 'Remove cloudacorn.test from workspace').click();
  await button(page, 'Remove company').click();
  await button(page, 'Import mail export').click();
  await pick(page, fixture);
  await expect(button(page, 'Add cloudacorn.test')).toHaveCount(0);
  await expect(button(page, 'Add keep.test')).toHaveCount(0);
  const ledger = page.getByTestId('rejected-domains');
  await expect(ledger).toContainText('Session-only');
  await button(page, 'Suggest cloudacorn.test again').click();
  await expect(ledger).not.toContainText('cloudacorn.test');
  await expect(ledger).toContainText('keep.test');
  await expect(button(page, 'Add cloudacorn.test')).toHaveCount(0);
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await expect(button(page, 'Open cloudacorn.test')).toHaveCount(0);
  await button(page, 'Import mail export').click();
  await pick(page, fixture);
  await expect(button(page, 'Add cloudacorn.test')).toBeVisible();
  await expect(button(page, 'Add keep.test')).toHaveCount(0);
  await ledger.scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('precision-reconsider.png') });
  expect(await page.evaluate(() => localStorage.getItem('privacy-map:personal:v2'))).toBeNull();
  expect(log).toEqual({ requests: [], errors: [] });
});

test('www public samples display for the bare company domain with exactness disclosure', async ({
  page,
}, info) => {
  const log = watchLocal(page);
  await page.goto('/import');
  await pick(page, message('411.com'));
  await button(page, 'Add 411.com').click();
  await button(page, 'View my map').click();
  await continueImportNavigation(page);
  await button(page, 'Open 411.com').click();
  await page.getByRole('button', { name: /^Explore \d+ sampled website requests?$/ }).click();
  const web = page.getByTestId('website-trackers');
  await expect(web).toContainText('One leading www. is treated as the same site');
  await expect(web).toContainText('other subdomains are not matched to the base domain');
  await expect(page.getByTestId('website-request-graph')).toContainText('loads requests to');
  await expect(web).not.toContainText('No exact site match');
  await web.scrollIntoViewIfNeeded();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('precision-trackers.png') });
  await page
    .getByTestId('website-request-graph')
    .locator(':scope > div')
    .first()
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('precision-tracker-rows.png') });
  expect(log).toEqual({ requests: [], errors: [] });
});

test('reported marketing subjects stay unticked email-only suggestions', async ({ page }) => {
  const log = watchLocal(page);
  await page.goto('/import');
  await pick(
    page,
    reportedMarketing.map((subject, i) => message(`marketing${i}.test`, subject)).join(''),
  );
  await expect(button(page, 'Add these 0 companies to my map')).toBeDisabled();
  await expect(button(page, 'Select all 7 other-email domains')).toBeEnabled();
  for (let i = 0; i < 7; i++)
    await expect(button(page, `Select marketing${i}.test`)).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  await expect(page.getByTestId('holding-inference')).toHaveCount(7);
  await expect(
    page.getByTestId('holding-inference').filter({ hasText: 'Email address' }),
  ).toHaveCount(7);
  await expect(page.getByText(/your postal address|your billing/)).toHaveCount(0);
  expect(log).toEqual({ requests: [], errors: [] });
});
