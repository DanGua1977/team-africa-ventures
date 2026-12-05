// Search and AI visibility (Dec 2026). In its own file so it merges cleanly beside other open branches.
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/approach/', '/portfolio/', '/team/', '/contact/'];

test('every page has a unique title and a description search engines will not cut off', async ({ page }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const title = await page.title();
    const description = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    expect(description.length, `${path} description length`).toBeGreaterThan(60);
    expect(description.length, `${path} description length`).toBeLessThanOrEqual(160);
    titles.add(title);
    descriptions.add(description);
  }
  expect(titles.size).toBe(PAGES.length);
  expect(descriptions.size).toBe(PAGES.length);
});

test('the not-found page asks search engines not to index it and claims no canonical address', async ({ page }) => {
  await page.goto('/does-not-exist');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test('share previews carry locale, image alt text and X card fields on every page', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_ZA');
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /Team Africa Ventures/);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', /Team Africa Ventures/);
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute('content', /.{60,}/);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', 'https://www.teamafricaventures.com/og.png');
  }
});

async function jsonLdTypes(page: import('@playwright/test').Page) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => {
    const data = JSON.parse(b);
    return data['@graph'] ?? [data];
  });
  return nodes;
}

test('structured data describes the website, the organisation with its logo, and each page', async ({ page }) => {
  await page.goto('/');
  const nodes = await jsonLdTypes(page);
  const types = nodes.map((n: { '@type': string }) => n['@type']);
  expect(types).toEqual(expect.arrayContaining(['WebSite', 'Organization', 'WebPage', 'ItemList']));
  const org = nodes.find((n: { '@type': string }) => n['@type'] === 'Organization');
  expect(org.logo).toBe('https://www.teamafricaventures.com/apple-touch-icon.png');
  expect(org.url).toBe('https://www.teamafricaventures.com');
});

test('the team page lists each person in structured data, with their LinkedIn profile where known', async ({ page }) => {
  await page.goto('/team/');
  const nodes = await jsonLdTypes(page);
  const people = nodes.filter((n: { '@type': string }) => n['@type'] === 'Person');
  const names = people.map((p: { name: string }) => p.name);
  for (const name of ['Wayne Gosling', 'Igor Miazek', 'Tala Flaifel', 'William Chin']) {
    expect(names).toContain(name);
  }
  expect(names).not.toContain('Daniel Guasco'); // off the team page at his request, 3 Dec 2026
  const william = people.find((p: { name: string }) => p.name === 'William Chin');
  expect(william.sameAs).toContain('https://www.linkedin.com/in/willc111/');
  expect(william.worksFor['@id']).toBe('https://www.teamafricaventures.com/#org');
});

test('robots.txt welcomes search and AI crawlers and points to the sitemap', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended']) {
    expect(robots).toContain(`User-agent: ${bot}`);
  }
  expect(robots).not.toMatch(/Disallow: \/\s*$/m);
  expect(robots).toContain('Sitemap: https://www.teamafricaventures.com/sitemap-index.xml');
});

test('llms-full.txt gives AI tools the whole site in plain text, from the same data as the pages', async ({ request }) => {
  const res = await request.get('/llms-full.txt');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('text/plain');
  const text = await res.text();
  for (const name of ['Twangoo', 'WumDrop', 'Bulbshare', 'JinPay', 'Wayne Gosling', 'William Chin', 'info@teamafricaventures.com']) {
    expect(text).toContain(name);
  }
  expect(text).not.toContain('Daniel Guasco'); // off the team page at his request, 3 Dec 2026
  const index = await (await request.get('/llms.txt')).text();
  expect(index).toContain('https://www.teamafricaventures.com/llms-full.txt');
});

test('the sitemap lists every page with a last-modified date', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text();
  for (const path of PAGES) expect(xml).toContain(`<loc>https://www.teamafricaventures.com${path}</loc>`);
  expect((xml.match(/<lastmod>/g) ?? []).length).toBe(PAGES.length);
});

test('the bare domain redirects permanently to www, but the health check still answers', async () => {
  const { request: httpRequest } = await import('node:http');
  const get = (path: string, host: string) =>
    new Promise<{ status: number; location?: string }>((resolve, reject) => {
      const req = httpRequest({ host: '127.0.0.1', port: 4322, path, headers: { Host: host } }, (res) => {
        res.resume();
        resolve({ status: res.statusCode ?? 0, location: res.headers.location });
      });
      req.on('error', reject);
      req.end();
    });
  const page = await get('/team/?x=1', 'teamafricaventures.com');
  expect(page.status).toBe(301);
  expect(page.location).toBe('https://www.teamafricaventures.com/team/?x=1');
  expect((await get('/healthz', 'teamafricaventures.com')).status).toBe(200);
  expect((await get('/team/', 'www.teamafricaventures.com')).status).toBe(200);
});

test('structured data and the AI text files name our LinkedIn page and Crunchbase profile', async ({ page, request }) => {
  await page.goto('/');
  const nodes = await jsonLdTypes(page);
  const org = nodes.find((n: { '@type': string }) => n['@type'] === 'Organization');
  expect(org.sameAs).toEqual([
    'https://www.linkedin.com/company/team-africa-ventures/',
    'https://www.crunchbase.com/organization/team-africa-ventures',
  ]);
  for (const file of ['/llms.txt', '/llms-full.txt']) {
    const text = await (await request.get(file)).text();
    expect(text).toContain('https://www.linkedin.com/company/team-africa-ventures/');
    expect(text).toContain('https://www.crunchbase.com/organization/team-africa-ventures');
  }
});
