// Accessibility on every page, at both widths (the desktop and mobile projects) and in both themes.
// axe checks WCAG 2.1 A and AA; serious or critical problems fail the build (5 Dec 2026 audit).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/approach/', '/portfolio/', '/team/', '/contact/', '/contact/sent/', '/contact/not-sent/', '/no-such-page/'];

for (const scheme of ['light', 'dark'] as const) {
  for (const path of PAGES) {
    test(`${path} has no serious or critical accessibility problems (${scheme})`, async ({ page }) => {
      // Reduced motion shows every block at once, so nothing is checked mid-animation.
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const problems = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      expect(problems).toEqual([]);
    });
  }
}

test('the home link is named with the words it shows', async ({ page }) => {
  await page.goto('/');
  const home = page.locator('.site-header__home');
  const shown = (await home.textContent())?.replace(/\s+/g, ' ').trim();
  expect(shown).toBe('Team Africa Ventures');
  await expect(home).toHaveAccessibleName(new RegExp(`^${shown}`));
});
