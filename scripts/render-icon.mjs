import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 64, height: 64 }, deviceScaleFactor: 2 });
  await page.setContent(
    `<body style="margin:0">${await readFile('assets/favicon.svg', 'utf8')}</body>`,
  );
  await page.locator('svg').screenshot({ path: 'assets/favicon.png', omitBackground: true });
} finally {
  await browser.close();
}
