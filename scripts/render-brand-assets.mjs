// Regenerates public/og.png, public/apple-touch-icon.png, public/favicon-32.png and
// public/email/tav-logo-v2.png (the email signature logo)
// from scripts/brand-assets.html. Run: node scripts/render-brand-assets.mjs
// Needs a Playwright Chromium (npx playwright install chromium) or CHROME_PATH.
// public/favicon.svg is hand-written; keep its mark in step with this file.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const html = new URL('./brand-assets.html', import.meta.url).href;
const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);
const page = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
await page.goto(html);
await page.evaluate(() => document.fonts.ready);
if (!(await page.evaluate(() => document.fonts.check('800 104px U')))) {
  throw new Error('Urbanist did not load; run npm ci first.');
}
await page.locator('#og').screenshot({ path: out('og.png') });
await page.locator('#icon180').screenshot({ path: out('apple-touch-icon.png') });
await page.locator('#icon32').screenshot({ path: out('favicon-32.png') });
await page.locator('#email-logo').screenshot({ path: out('email/tav-logo-v2.png') });
// public/email/tav-logo.png (the old mark) is left alone: signatures installed before Dec 2026 load it.
await browser.close();
console.log('Rendered og.png, apple-touch-icon.png, favicon-32.png and email/tav-logo-v2.png');
