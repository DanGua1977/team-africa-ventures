// Positioning wording (8 Dec 2026). Wayne: TAV is technically not a venture studio, so the site calls it
// a venture builder. No public page, metadata or AI summary may call TAV a "studio".
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/approach/', '/portfolio/', '/team/', '/contact/', '/insights/', '/insights/we-build-ai-first-companies/'];
const TEXT = ['/llms.txt', '/llms-full.txt'];

test('no page, title or description calls TAV a studio', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const html = await page.content();
    expect(html, `${path} still says studio`).not.toMatch(/studio/i);
  }
});

test('the AI summaries call TAV a venture builder, not a studio', async ({ request }) => {
  for (const path of TEXT) {
    const text = await (await request.get(path)).text();
    expect(text, `${path} still says studio`).not.toMatch(/studio/i);
    expect(text, path).toContain('venture builder');
  }
});

test('the home page title and description say venture builder', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/venture builder/i);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /venture builder/);
});
