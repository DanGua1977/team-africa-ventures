// Findings from the weekly ZAP baseline of 7 Dec 2026 (issue #43): the security policy no longer
// allows inline scripts or styles wholesale, every response isolates the site from other origins,
// and the alerts accepted as by design are written down with a reason.
// Raw requests go through node:http so headers are read exactly as sent.
import { test, expect } from '@playwright/test';
import { request as httpRequest } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

type Raw = { status: number; headers: Record<string, string | string[] | undefined>; body: Buffer };

function raw(path: string, opts: { host?: string; method?: string; headers?: Record<string, string>; body?: string } = {}) {
  return new Promise<Raw>((resolve, reject) => {
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port: 4322,
        path,
        method: opts.method ?? 'GET',
        headers: { Host: opts.host ?? '127.0.0.1', ...opts.headers },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
      },
    );
    req.on('error', reject);
    if (opts.body) req.write(opts.body);
    req.end();
  });
}

const PAGES = ['/', '/approach/', '/portfolio/', '/team/', '/insights/', '/contact/', '/contact/sent/', '/contact/not-sent/', '/no-such-page/'];

/** The fixed pages, every page in the sitemap and every insights piece the index links to. */
async function everyPage() {
  const sitemap = (await raw('/sitemap-0.xml')).body.toString('utf8');
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(listed.length, 'pages listed in the sitemap').toBeGreaterThan(0);
  const index = (await raw('/insights/')).body.toString('utf8');
  const pieces = [...index.matchAll(/href="(\/insights\/[^"#?]+\/)"/g)].map((m) => m[1]);
  return [...new Set([...PAGES, ...listed, ...pieces])];
}

const policyOf = (res: Raw) => String(res.headers['content-security-policy'] ?? '');
/** The hashes one directive of a policy allows. */
const hashesIn = (csp: string, directive: string): string[] => [
  ...((csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${directive} `)) ?? '').match(/'sha256-[^']+'/g) ?? []),
];

const otherResponses = (): Array<[string, Promise<Raw>]> => [
  ['slash redirect', raw('/team')],
  ['bad path', raw('/%')],
  ['wrong method', raw('/', { method: 'DELETE' })],
  ['contact GET', raw('/api/contact')],
  [
    'contact cross-site',
    raw('/api/contact', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://evil.example' },
      body: '',
    }),
  ],
  ['health check', raw('/healthz')],
  ['sitemap redirect', raw('/sitemap.xml')],
  ['bare-domain redirect', raw('/team/', { host: 'teamafricaventures.com' })],
  ['Railway redirect', raw('/team/', { host: 'web-production-3596e84d.up.railway.app' })],
  ['robots.txt', raw('/robots.txt')],
  ['favicon', raw('/favicon.svg')],
];

test('no response allows inline scripts or styles wholesale', async () => {
  const cases: Array<[string, Promise<Raw>]> = [...(await everyPage()).map((p): [string, Promise<Raw>] => [p, raw(p)]), ...otherResponses()];
  for (const [name, pending] of cases) {
    const csp = String((await pending).headers['content-security-policy'] ?? '');
    expect(csp, name).toContain("script-src 'self'");
    expect(csp, name).toContain("style-src 'self'");
    expect(csp, name).not.toContain("'unsafe-inline'");
    expect(csp, name).not.toContain("'unsafe-eval'");
    expect(csp, name).not.toContain("'unsafe-hashes'");
  }
});

test('a page\'s policy allows its own inline blocks and no other page\'s; other responses allow none', async () => {
  const home = policyOf(await raw('/'));
  const contact = policyOf(await raw('/contact/'));
  expect(hashesIn(home, 'script-src').length).toBeGreaterThan(0);
  expect(hashesIn(home, 'style-src').length + hashesIn(contact, 'style-src').length).toBeGreaterThan(0);
  // The contact page has the form script; the home page must not be able to run it.
  const onlyContact = hashesIn(contact, 'script-src').filter((hash) => !hashesIn(home, 'script-src').includes(hash));
  expect(onlyContact.length).toBeGreaterThan(0);
  // A script hash never lands in the style list, or the other way round.
  for (const hash of hashesIn(contact, 'script-src')) expect(hashesIn(contact, 'style-src')).not.toContain(hash);
  for (const [name, pending] of otherResponses()) expect(policyOf(await pending), name).not.toContain('sha256-');
});

test('every page still runs its own scripts and styles, with nothing refused by the policy', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __refused: string[] };
    w.__refused = [];
    document.addEventListener('securitypolicyviolation', (e) => w.__refused.push(`${e.effectiveDirective} ${e.blockedURI} line ${e.lineNumber}`));
  });
  const consoleRefusals: string[] = [];
  page.on('console', (m) => {
    if (/content security policy|refused to (execute|apply|load)/i.test(m.text())) consoleRefusals.push(m.text());
  });
  for (const path of await everyPage()) {
    await page.goto(path, { waitUntil: 'load' });
    const refused = await page.evaluate(() => (window as unknown as { __refused: string[] }).__refused);
    expect(refused, path).toEqual([]);
    // The script in the head ran: it is what switches scroll reveals on.
    await expect(page.locator('html'), path).toHaveClass(/js-motion/);
  }
  expect(consoleRefusals).toEqual([]);
});

test('a script, a style block or a style attribute added to a page is refused', async ({ page }) => {
  await page.goto('/');
  const outcome = await page.evaluate(
    () =>
      new Promise<{ ran: boolean; outline: string; colour: string }>((resolve) => {
        const script = document.createElement('script');
        script.textContent = 'window.__injected = true';
        document.body.append(script);
        const style = document.createElement('style');
        style.textContent = 'body { outline: 3px solid rgb(255, 0, 0) !important; }';
        document.head.append(style);
        const probe = document.createElement('p');
        probe.setAttribute('style', 'color: rgb(255, 0, 0) !important');
        document.body.append(probe);
        setTimeout(
          () =>
            resolve({
              ran: (window as unknown as { __injected?: boolean }).__injected === true,
              outline: getComputedStyle(document.body).outlineStyle,
              colour: getComputedStyle(probe).color,
            }),
          150,
        );
      }),
  );
  expect(outcome.ran).toBe(false);
  expect(outcome.outline).toBe('none');
  expect(outcome.colour).not.toBe('rgb(255, 0, 0)');
});

test('every response keeps the site apart from other origins', async () => {
  const cases: Array<[string, Promise<Raw>]> = [['page', raw('/')], ['404', raw('/no-such-page/')], ...otherResponses()];
  for (const [name, pending] of cases) {
    const res = await pending;
    expect(res.headers['cross-origin-opener-policy'], name).toBe('same-origin');
    // credentialless, not require-corp: the buyer logos come from img.logo.dev, which require-corp
    // would refuse unless Logo.dev opted in.
    expect(res.headers['cross-origin-embedder-policy'], name).toBe('credentialless');
    expect(['same-origin', 'cross-origin'], name).toContain(res.headers['cross-origin-resource-policy']);
  }
});

test('pages, styles and the contact endpoint can only be loaded by this site', async () => {
  const home = (await raw('/')).body.toString('utf8');
  const stylesheet = home.match(/href="(\/_astro\/[^"]+\.css)"/)?.[1];
  expect(stylesheet).toBeTruthy();
  for (const path of ['/', '/contact/', '/no-such-page/', '/robots.txt', '/llms.txt', '/api/contact', stylesheet as string]) {
    expect((await raw(path)).headers['cross-origin-resource-policy'], path).toBe('same-origin');
  }
});

test('images can still be shown elsewhere: the email signature logo, the share card and the icons', async () => {
  for (const path of ['/email/tav-logo-v2.png', '/email/tav-logo.png', '/og.png', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png']) {
    const res = await raw(path);
    expect(res.status, path).toBe(200);
    expect(res.headers['cross-origin-resource-policy'], path).toBe('cross-origin');
  }
});

test('an image asked for on the bare domain or the Railway address can be followed from elsewhere', async () => {
  for (const host of ['teamafricaventures.com', 'web-production-3596e84d.up.railway.app']) {
    const image = await raw('/email/tav-logo-v2.png', { host });
    expect(image.status, host).toBe(301);
    expect(image.headers.location, host).toBe('https://www.teamafricaventures.com/email/tav-logo-v2.png');
    expect(image.headers['cross-origin-resource-policy'], host).toBe('cross-origin');
    // A page on the same address is still for this site only.
    expect((await raw('/team/', { host })).headers['cross-origin-resource-policy'], host).toBe('same-origin');
  }
});

test('no image we serve relies on inline styles, which the policy would refuse', () => {
  const svgs = (readdirSync('dist', { recursive: true }) as string[]).filter((file) => file.toLowerCase().endsWith('.svg'));
  expect(svgs.length).toBeGreaterThan(0);
  for (const file of svgs) {
    const svg = readFileSync(join('dist', file), 'utf8');
    expect(svg, file).not.toMatch(/<style\b/i);
    expect(svg, file).not.toMatch(/\sstyle\s*=/i);
    expect(svg, file).not.toMatch(/<script\b/i);
  }
});

test('each scanner alert accepted as by design is written down with a reason, and the fixed ones stay watched', () => {
  const lines = readFileSync('.zap/rules.tsv', 'utf8').split('\n');
  const rules = lines.filter((line) => line.trim() !== '' && !line.startsWith('#'));
  // No blank lines: the scan action reads the second column of every line that is not a comment.
  expect(lines.slice(0, -1).filter((line) => line.trim() === '')).toEqual([]);
  expect(rules.length).toBeGreaterThan(0);
  for (const rule of rules) {
    const fields = rule.split('\t');
    expect(fields, rule).toHaveLength(3);
    expect(fields[0], rule).toMatch(/^\d+$/);
    expect(fields[1], rule).toBe('IGNORE');
    expect(fields[2], rule).toMatch(/^\(.{20,}\)$/);
  }
  const ignored = rules.map((rule) => rule.split('\t')[0]);
  expect(ignored).not.toContain('10055'); // the security policy
  expect(ignored).not.toContain('90004'); // isolation from other origins
  expect(new Set(ignored).size).toBe(ignored.length);
  expect(readFileSync('.github/workflows/weekly.yml', 'utf8')).toMatch(/rules_file_name:\s*'?\.zap\/rules\.tsv'?/);
});
