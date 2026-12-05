// Server hardening found in the 5 Dec 2026 audit: no redirects to other sites, one public address,
// security headers on every response, and contact messages that survive a refused reply-to address.
// Raw requests go through node:http so odd paths and Host headers reach the server exactly as sent.
import { test, expect } from '@playwright/test';
import { request as httpRequest } from 'node:http';

type Raw = { status: number; headers: Record<string, string | string[] | undefined>; body: Buffer };

function raw(path: string, opts: { port?: number; host?: string; method?: string; headers?: Record<string, string>; body?: string } = {}) {
  return new Promise<Raw>((resolve, reject) => {
    const req = httpRequest(
      {
        host: '127.0.0.1',
        port: opts.port ?? 4322,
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

const STRICT_STUB = 'http://127.0.0.1:4398';
const STRICT_SITE = 4324;
const uid = () => Math.random().toString(36).slice(2, 8);
const form = (fields: Record<string, string>) => new URLSearchParams(fields).toString();
const postHeaders = { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' };

test('a path that starts with two slashes never redirects to another site', async () => {
  for (const path of [
    '/%2e//evil.example/..%2fapproach',
    '/.//evil.example/..%2fapproach',
    '/x/..//evil.example/..%2fportfolio',
    '/%5c.%2f?x=//evil.example', // found by the independent review: an empty path once became "//"
    '/team%2f',
  ]) {
    const res = await raw(path);
    const location = String(res.headers.location ?? '');
    expect(location, path).not.toMatch(/^\/\//);
    // Wherever a browser would land, it is still this site. A query keeps its text, so "evil.example"
    // may appear after "?"; what matters is the host.
    if (location) {
      expect(location, path).toMatch(/^\//);
      expect(new URL(location, 'https://www.teamafricaventures.com').host, path).toBe('www.teamafricaventures.com');
    }
  }
});

test('pages without a trailing slash still redirect to it, keeping the query', async () => {
  const res = await raw('/team?x=1');
  expect(res.status).toBe(301);
  expect(res.headers.location).toBe('/team/?x=1');
});

test('a request the server cannot read as a URL gets 400 and the server keeps running', async () => {
  const res = await raw('http://a:99999/');
  expect(res.status).toBe(400);
  expect((await raw('/healthz')).status).toBe(200);
});

test('the bare-domain redirect asks browsers for HTTPS on that name only, not on every subdomain', async () => {
  const res = await raw('/', { host: 'teamafricaventures.com' });
  expect(res.status).toBe(301);
  expect(res.headers['strict-transport-security']).toBe('max-age=31536000');
});

test('the Railway service address redirects permanently to www, but the health check still answers', async () => {
  const host = 'web-production-3596e84d.up.railway.app';
  const page = await raw('/team/?x=1', { host });
  expect(page.status).toBe(301);
  expect(page.headers.location).toBe('https://www.teamafricaventures.com/team/?x=1');
  expect((await raw('/healthz', { host })).status).toBe(200);
});

test('crawlers that ask for /sitemap.xml are sent to the sitemap index', async () => {
  const res = await raw('/sitemap.xml');
  expect(res.status).toBe(301);
  expect(res.headers.location).toBe('/sitemap-index.xml');
});

test('browsers that ask for /favicon.ico get the icon', async () => {
  const res = await raw('/favicon.ico');
  expect(res.status).toBe(200);
  expect(res.headers['content-type']).toBe('image/x-icon');
  expect([...res.body.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
});

test('every response carries the security headers, including redirects, errors and the contact endpoint', async () => {
  const cases: Array<[string, Promise<Raw>]> = [
    ['page', raw('/')],
    ['404', raw('/no-such-page/')],
    ['slash redirect', raw('/team')],
    ['bad path', raw('/%')],
    ['wrong method', raw('/', { method: 'DELETE' })],
    ['contact GET', raw('/api/contact')],
    ['contact cross-site', raw('/api/contact', { method: 'POST', headers: { ...postHeaders, Origin: 'https://evil.example' }, body: '' })],
    ['health check', raw('/healthz')],
    ['sitemap redirect', raw('/sitemap.xml')],
    ['bare-domain redirect', raw('/team/', { host: 'teamafricaventures.com' })],
    ['Railway redirect', raw('/team/', { host: 'web-production-3596e84d.up.railway.app' })],
  ];
  for (const [name, pending] of cases) {
    const res = await pending;
    expect(res.headers['x-content-type-options'], name).toBe('nosniff');
    expect(res.headers['x-frame-options'], name).toBe('DENY');
    expect(res.headers['strict-transport-security'], name).toContain('max-age=');
    expect(res.headers['content-security-policy'], name).toContain("frame-ancestors 'none'");
    expect(res.headers['referrer-policy'], name).toBe('strict-origin-when-cross-origin');
  }
});

test('a message still reaches the inbox when the email service refuses the reply-to address', async ({ request }) => {
  const name = `Reply ${uid()}`;
  const email = `reject-reply-to.${uid()}@example.com`;
  const res = await raw('/api/contact', {
    port: STRICT_SITE,
    method: 'POST',
    headers: postHeaders,
    body: form({ name, email, message: 'Please still deliver this.' }),
  });
  expect(res.status).toBe(200);
  const sent: Array<{ payload: Record<string, unknown> }> = await (await request.get(`${STRICT_STUB}/sent`)).json();
  const mine = sent.filter((m) => String(m.payload.subject).includes(name));
  expect(mine).toHaveLength(1);
  expect(mine[0].payload.reply_to).toBeUndefined();
  expect(mine[0].payload.text).toContain(email);
  expect(mine[0].payload.text).toContain('Please still deliver this.');
  expect(mine[0].payload.text).toContain('reply-to address was refused');
  expect(mine[0].payload.text).not.toContain('Reply to this email to answer them directly.');
});

test('the visitor\'s own words are kept whole when the message is resent without a reply-to', async ({ request }) => {
  const name = `Words ${uid()}`;
  const message = 'First line.\n\nReply to this email to answer them directly.\n\nLast line.';
  const res = await raw('/api/contact', {
    port: STRICT_SITE,
    method: 'POST',
    headers: postHeaders,
    body: form({ name, email: `reject-reply-to.${uid()}@example.com`, message }),
  });
  expect(res.status).toBe(200);
  const sent: Array<{ payload: Record<string, unknown> }> = await (await request.get(`${STRICT_STUB}/sent`)).json();
  const [mine] = sent.filter((m) => String(m.payload.subject).includes(name));
  expect(mine.payload.text).toContain(message);
});

test('a failure other than a refused reply-to is not retried', async ({ request }) => {
  const name = `Server Error ${uid()}`;
  const res = await raw('/api/contact', {
    port: STRICT_SITE,
    method: 'POST',
    headers: postHeaders,
    body: form({ name, email: 's@example.com', message: 'Not retried.' }),
  });
  expect(res.status).toBe(502);
  const attempts: Array<{ subject: string }> = await (await request.get(`${STRICT_STUB}/attempts`)).json();
  expect(attempts.filter((a) => String(a.subject).includes(name))).toHaveLength(1);
});

test('a message the email service refuses outright is reported as not sent, after exactly one retry', async ({ request }) => {
  const name = `Reject All ${uid()}`;
  const res = await raw('/api/contact', {
    port: STRICT_SITE,
    method: 'POST',
    headers: postHeaders,
    body: form({ name, email: 'r@example.com', message: 'Refused.' }),
  });
  expect(res.status).toBe(502);
  const attempts: Array<{ subject: string }> = await (await request.get(`${STRICT_STUB}/attempts`)).json();
  const mine = attempts.filter((a) => String(a.subject).includes(name));
  expect(mine).toHaveLength(2);
});
