// Buyer logos (Dec 2026). Tests never call Logo.dev: a missing local image stands in for a logo
// Logo.dev will not serve.
import { test, expect } from '@playwright/test';
import { buyerLogos } from '../src/data/site';

test('a buyer logo that fails to load is removed, leaving the buyer\'s name', async ({ page }) => {
  await page.goto('/');
  const item = page.locator('.marquee__item').first();
  const name = (await item.textContent())?.trim() ?? '';
  await item.evaluate((el) => {
    const img = document.createElement('img');
    img.className = 'marquee__logo';
    img.alt = '';
    img.src = '/no-such-logo.png';
    el.prepend(img);
  });
  await expect(page.locator('.marquee__logo')).toHaveCount(0);
  await expect(item).toHaveText(name);
});

test('Massmart (Walmart) takes its logo from massmart.co.za, because Logo.dev does not serve walmart.com', () => {
  const massmart = buyerLogos.find((b) => b.name === 'Massmart (Walmart)');
  expect(massmart?.domain).toBe('massmart.co.za');
});
