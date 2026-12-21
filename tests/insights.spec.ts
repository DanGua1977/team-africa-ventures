// The insights section (Dec 2026): weekly pieces as markdown in src/content/insights, public only once
// `draft: true` is removed. Two builds are tested: the real site on 4322, and a second build made from
// tests/fixtures/insights on 4325, so the published case runs in CI before any real piece is live.
import { test, expect, type APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FIXTURE = 'http://127.0.0.1:4325';
const SITE = 'https://www.teamafricaventures.com';

type Piece = { slug: string; title: string; draft: boolean; text: string };

// Reads the markdown files themselves, so these tests follow the real content as pieces are published.
function pieces(dir: string): Piece[] {
  let files: string[] = [];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
  return files.map((file) => {
    const text = readFileSync(join(dir, file), 'utf8');
    const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const field = (key: string) =>
      front.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1]?.trim().replace(/^['"]|['"]$/g, '');
    return {
      slug: file.replace(/\.md$/, ''),
      title: field('title') ?? '',
      draft: field('draft') === 'true',
      text,
    };
  });
}

const real = pieces('src/content/insights');
const realPublished = real.filter((p) => !p.draft);

const FIRST = { slug: 'first-fixture', title: 'Fixture piece published in January', author: 'Fixture Author One' };
const SECOND = { slug: 'second-fixture', title: 'Fixture piece published in February', author: 'Fixture Author Two' };
const DRAFT = { slug: 'draft-fixture', title: 'Fixture draft that must not be published' };

const text = async (request: APIRequestContext, url: string) => {
  const res = await request.get(url);
  return res.ok() ? res.text() : '';
};

async function expectNotAnywhere(request: APIRequestContext, base: string, slug: string, title: string) {
  expect((await request.get(`${base}/insights/${slug}/`)).status(), `${base} serves the draft ${slug}`).toBe(404);
  for (const path of ['/insights/', '/sitemap-index.xml', '/sitemap-insights.xml', '/llms.txt', '/llms-full.txt']) {
    const body = await text(request, `${base}${path}`);
    expect(body, `${path} names the draft ${slug}`).not.toContain(title);
    expect(body, `${path} links the draft ${slug}`).not.toContain(`/insights/${slug}/`);
  }
}

test('a draft piece is not served, listed, put in the sitemap or named in the AI text files', async ({ request }) => {
  for (const draft of real.filter((p) => p.draft)) await expectNotAnywhere(request, '', draft.slug, draft.title);
  await expectNotAnywhere(request, FIXTURE, DRAFT.slug, DRAFT.title);
});

test('the menu shows Insights only once a piece is published, and an empty insights page stays out of search', async ({ page, request }) => {
  const menuLink = (p: typeof page) => p.locator('#site-nav a', { hasText: /^Insights$/ });

  await page.goto('/insights/');
  const index = await text(request, '/sitemap-index.xml');
  if (realPublished.length === 0) {
    await expect(menuLink(page)).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(index).not.toContain('sitemap-insights.xml');
  } else {
    await expect(menuLink(page)).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    expect(index).toContain(`${SITE}/sitemap-insights.xml`);
  }

  await page.goto(`${FIXTURE}/`);
  await expect(menuLink(page)).toHaveCount(1);
  await expect(menuLink(page)).toHaveAttribute('href', '/insights/');
  await page.goto(`${FIXTURE}/insights/`);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('the footer lists the same pages as the menu, so Insights is in it once a piece is published', async ({ page }) => {
  const footerLink = (p: typeof page) =>
    p.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Insights', exact: true });
  // Footer: Home, then the menu's pages in the same order (not the menu's mobile "Build with us" button).
  const sameAsMenu = async (p: typeof page) => {
    const menu = await p.locator('#site-nav li:not(.site-nav__cta-mobile) a').allTextContents();
    const footer = await p.getByRole('navigation', { name: 'Footer' }).getByRole('link').allTextContents();
    expect(footer.map((t) => t.trim())).toEqual(['Home', ...menu.map((t) => t.trim())]);
  };

  await page.goto('/');
  await expect(footerLink(page)).toHaveCount(realPublished.length ? 1 : 0);
  await sameAsMenu(page);

  await page.goto(`${FIXTURE}/`);
  await expect(footerLink(page)).toHaveCount(1);
  await expect(footerLink(page)).toHaveAttribute('href', '/insights/');
  await sameAsMenu(page);
});

test('published pieces are listed newest first, with title, pillar, date and author', async ({ page }) => {
  await page.goto(`${FIXTURE}/insights/`);
  const items = page.getByRole('list', { name: 'Published pieces' }).getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).getByRole('heading', { level: 2 })).toHaveText(SECOND.title);
  await expect(items.nth(1).getByRole('heading', { level: 2 })).toHaveText(FIRST.title);
  await expect(items.nth(0)).toContainText('Build log');
  await expect(items.nth(0)).toContainText(SECOND.author);
  await expect(items.nth(0).locator('time')).toHaveAttribute('datetime', '2026-02-02');
  await expect(items.nth(0).locator('time')).toHaveText('2 February 2026');
  await items.nth(1).getByRole('link', { name: FIRST.title }).click();
  await expect(page).toHaveURL(`${FIXTURE}/insights/${FIRST.slug}/`);
});

test('a published piece has its own title, description, canonical address and Article structured data', async ({ page }) => {
  await page.goto(`${FIXTURE}/insights/${FIRST.slug}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FIRST.title);
  await expect(page).toHaveTitle(`${FIRST.title} | Team Africa Ventures`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'A test piece used to check how published insights render, list and reach the sitemap and the AI text files.',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/insights/${FIRST.slug}/`);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('main')).toContainText(`By ${FIRST.author}`);
  await expect(page.locator('main time').first()).toHaveAttribute('datetime', '2026-01-05');
  await expect(page.locator('main')).toContainText('The first fixture body sentence');

  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [JSON.parse(b)]);
  const article = nodes.find((n: { '@type': string }) => n['@type'] === 'Article');
  expect(article).toBeTruthy();
  expect(article.headline).toBe(FIRST.title);
  expect(article.datePublished).toBe('2026-01-05');
  expect(article.author).toEqual({ '@type': 'Person', name: FIRST.author });
  expect(article.publisher).toEqual({ '@id': `${SITE}/#org` });
  expect(article.mainEntityOfPage).toBe(`${SITE}/insights/${FIRST.slug}/`);
});

test('a piece links to its LinkedIn version only when one is set', async ({ page }) => {
  await page.goto(`${FIXTURE}/insights/${FIRST.slug}/`);
  await expect(page.getByRole('link', { name: 'Also on LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/pulse/fixture-piece-one',
  );
  await page.goto(`${FIXTURE}/insights/${SECOND.slug}/`);
  await expect(page.getByRole('link', { name: 'Also on LinkedIn' })).toHaveCount(0);
});

test('published pieces are in the sitemap and both AI text files, and in full in llms-full.txt', async ({ request }) => {
  const index = await text(request, `${FIXTURE}/sitemap-index.xml`);
  expect(index).toContain(`<loc>${SITE}/sitemap-insights.xml</loc>`);
  const sitemap = await text(request, `${FIXTURE}/sitemap-insights.xml`);
  expect(sitemap).toContain(`<loc>${SITE}/insights/</loc>`);
  expect(sitemap).toContain(`<loc>${SITE}/insights/${FIRST.slug}/</loc><lastmod>2026-01-05</lastmod>`);
  expect(sitemap).toContain(`<loc>${SITE}/insights/${SECOND.slug}/</loc><lastmod>2026-02-02</lastmod>`);

  const llms = await text(request, `${FIXTURE}/llms.txt`);
  const full = await text(request, `${FIXTURE}/llms-full.txt`);
  for (const piece of [FIRST, SECOND]) {
    expect(llms).toContain(`[${piece.title}](${SITE}/insights/${piece.slug}/)`);
    expect(full).toContain(piece.title);
  }
  expect(full).toContain('The first fixture body sentence exists');
  expect(full).toContain('The second fixture body sentence exists');
});

for (const scheme of ['light', 'dark'] as const) {
  for (const path of ['/insights/', `/insights/${FIRST.slug}/`]) {
    test(`${path} has no horizontal scroll and no serious or critical accessibility problems (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const res = await page.goto(`${FIXTURE}${path}`);
      expect(res?.status(), `${path} is a real page, not the not-found page`).toBe(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const problems = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      expect(problems).toEqual([]);
    });
  }
}

test('no published piece goes out with an unconfirmed marker or an unfilled placeholder', () => {
  for (const piece of realPublished) {
    expect(piece.text, `${piece.slug} still has a ⚠ VERIFY marker`).not.toContain('VERIFY');
    expect(piece.text, `${piece.slug} still has a placeholder in square brackets`).not.toMatch(/\[(Admission|TBC|TODO)[^\]]*\]/i);
  }
});

// Article 1 went out on 6 Dec 2026 under the company's name (Dan, 6 Dec: he stays off the site).
test('article 1 is published under Team Africa Ventures and credits the organisation, not a person', async ({ page }) => {
  const res = await page.goto('/insights/we-build-ai-first-companies/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We build AI-first companies. Here is what that means.');
  await expect(page.locator('main')).toContainText('By Team Africa Ventures');
  await expect(page.locator('main')).not.toContainText('VERIFY');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [JSON.parse(b)]);
  const article = nodes.find((n: { '@type': string }) => n['@type'] === 'Article');
  expect(article.author).toEqual({ '@id': `${SITE}/#org` });
  await page.goto('/insights/');
  await expect(page.getByRole('list', { name: 'Published pieces' })).toContainText('We build AI-first companies.');
});

// Article 2 goes out on 15 Dec 2026 under the company's name, newest first, linking back to article 1 and the
// approach page, and calling TAV a venture builder (Dan, 12 Dec 2026).
test('article 2 is published under Team Africa Ventures, is listed and links to our positions', async ({ page }) => {
  const res = await page.goto('/insights/one-person-billion-dollar-company/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The one-person billion-dollar company changes how we invest.',
  );
  const main = page.locator('main');
  await expect(main).toContainText('By Team Africa Ventures');
  await expect(main).toContainText('venture builder');
  await expect(main).not.toContainText('VERIFY');
  await expect(main.locator('a[href="/insights/we-build-ai-first-companies/"]')).toHaveCount(1);
  await expect(main.locator('a[href="/approach/"]').first()).toBeVisible();
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [JSON.parse(b)]);
  const article = nodes.find((n: { '@type': string }) => n['@type'] === 'Article');
  expect(article.author).toEqual({ '@id': `${SITE}/#org` });
  expect(article.datePublished).toBe('2026-12-15');
  await page.goto('/insights/');
  // No longer first once article 3 is out (11 Jan 2027), so this checks it is listed.
  await expect(page.getByRole('list', { name: 'Published pieces' })).toContainText(
    'The one-person billion-dollar company',
  );
});

// Article 3 goes out on Mon 21 Dec 2026 (Dan, 21 Dec: publish now, not 11 Jan) under the company's name: TAV's read of a16z's "Big Ideas 2027: Part 1",
// newest first, linking the a16z source, article 2 and the approach page, and calling TAV a venture builder
// (Dan, 16 Dec 2026).
test('article 3 is published under Team Africa Ventures, is listed and links its source and our positions', async ({ page }) => {
  const res = await page.goto('/insights/a16z-big-ideas-2027/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    "a16z's Big Ideas 2027 point at companies that learn.",
  );
  const main = page.locator('main');
  await expect(main).toContainText('By Team Africa Ventures');
  await expect(main).toContainText('venture builder');
  await expect(main).not.toContainText('VERIFY');
  await expect(main.locator('a[href="https://www.a16z.news/p/big-ideas-2027-part-1"]').first()).toBeVisible();
  await expect(main.locator('a[href="/insights/one-person-billion-dollar-company/"]')).toHaveCount(1);
  await expect(main.locator('a[href="/approach/"]').first()).toBeVisible();
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [JSON.parse(b)]);
  const article = nodes.find((n: { '@type': string }) => n['@type'] === 'Article');
  expect(article.author).toEqual({ '@id': `${SITE}/#org` });
  expect(article.datePublished).toBe('2026-12-21');
  await page.goto('/insights/');
  // No longer first once article 4 is out (18 Jan 2027), so this checks it is listed.
  await expect(page.getByRole('list', { name: 'Published pieces' })).toContainText("a16z's Big Ideas 2027");
});

// Article 4 is deployed with article 3 on 21 Dec 2026 and dated Tue 22 Dec, so it lists first (Dan, 21 Dec), under the company's name: TAV's read of a16z's "Big Ideas 2027: Part 2",
// newest first, linking the a16z source, article 3, article 2 and the approach page, and calling TAV a venture
// builder (Dan, 21 Dec 2026).
test('article 4 is published under Team Africa Ventures, lists first and links its source and our positions', async ({ page }) => {
  const res = await page.goto('/insights/a16z-big-ideas-2027-founders/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    "a16z's new founder class still needs skin in the game.",
  );
  const main = page.locator('main');
  await expect(main).toContainText('By Team Africa Ventures');
  await expect(main).toContainText('venture builder');
  await expect(main).not.toContainText('VERIFY');
  await expect(main.locator('a[href="https://www.a16z.news/p/big-ideas-2027-part-2"]').first()).toBeVisible();
  await expect(main.locator('a[href="/insights/a16z-big-ideas-2027/"]')).toHaveCount(1);
  await expect(main.locator('a[href="/insights/one-person-billion-dollar-company/"]')).toHaveCount(1);
  await expect(main.locator('a[href="/approach/"]').first()).toBeVisible();
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)['@graph'] ?? [JSON.parse(b)]);
  const article = nodes.find((n: { '@type': string }) => n['@type'] === 'Article');
  expect(article.author).toEqual({ '@id': `${SITE}/#org` });
  expect(article.datePublished).toBe('2026-12-22');
  await page.goto('/insights/');
  await expect(page.getByRole('list', { name: 'Published pieces' }).getByRole('listitem').first()).toContainText(
    "a16z's new founder class",
  );
});
