// Minimal production server for the static build in ./dist, plus the contact form endpoint.
// No dependencies: Node's http, fs and zlib, and the built-in fetch. Listens on $PORT (Railway sets it).
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync, existsSync } from 'node:fs';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { createHash } from 'node:crypto';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.svg']);

// The one public address. The bare domain and Railway's own service address move here permanently.
const CANONICAL = 'https://www.teamafricaventures.com';
const movesToCanonical = (host) => host === 'teamafricaventures.com' || host.endsWith('.up.railway.app');

// The security policy. Scripts and styles load from this site only. A page's own inline <script> and
// <style> blocks are allowed one by one, by hash (see policyFor); nothing is allowed wholesale, so
// style="" attributes, on*="" handlers and anything injected into a page are refused (ZAP, 7 Dec 2026).
const policy = (scripts = '', styles = '') =>
  `default-src 'self'; img-src 'self' data: https://img.logo.dev; style-src 'self'${styles}; script-src 'self'${scripts}; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:`;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': policy(),
  // Keep the site apart from other origins. Other sites can't hold a handle on our windows or load
  // our pages and files into theirs. Embedder policy is credentialless, not require-corp: the buyer
  // logos come from img.logo.dev, which require-corp would refuse unless Logo.dev opted in.
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// Images are the exception: the email signature logo, the share card and the icons are shown by mail
// apps and other sites, which same-origin would stop.
const SHOWN_ELSEWHERE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.ico']);

// Inline blocks in a built page. A script with a src is not inline.
const INLINE_SCRIPT = /<script\b(?![^>]*\ssrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi;
const INLINE_STYLE = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;
const pagePolicies = new Map(); // built page -> { stamp, value }

const hashesOf = (html, pattern) =>
  [...new Set([...html.matchAll(pattern)].map((m) => m[1]))]
    .map((text) => ` 'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`)
    .join('');

// The policy for one built page: the base policy plus a hash for each inline block in that page and
// no other. Worked out from the file itself and kept until the file changes, so a rebuild needs no
// restart and no list to keep in step by hand.
function policyFor(filePath, stat) {
  const stamp = `${stat.mtimeMs}:${stat.size}`;
  const known = pagePolicies.get(filePath);
  if (known && known.stamp === stamp) return known.value;
  let html;
  try {
    html = readFileSync(filePath, 'utf8');
  } catch {
    return policy(); // unreadable: the strict policy, never a looser one
  }
  const value = policy(hashesOf(html, INLINE_SCRIPT), hashesOf(html, INLINE_STYLE));
  pagePolicies.set(filePath, { stamp, value });
  return value;
}

// Every response carries the security headers, redirects and errors included.
function head(res, status, extra = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...extra });
}

function fileFor(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const safe = normalize(p).replace(/^([/\\])+/, '');
  const full = join(ROOT, safe);
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null; // path traversal guard
  return full;
}

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function send(req, res, status, filePath, extra = {}) {
  const ext = extname(filePath).toLowerCase();
  let stat;
  try {
    stat = statSync(filePath);
  } catch {
    // The file went away between the check and now: answer, don't let the request stop the process.
    head(res, 404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  const headers = {
    ...SECURITY_HEADERS,
    ...(ext === '.html' ? { 'Content-Security-Policy': policyFor(filePath, stat) } : {}),
    ...(SHOWN_ELSEWHERE.has(ext) ? { 'Cross-Origin-Resource-Policy': 'cross-origin' } : {}),
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': req.url.startsWith('/_astro/')
      ? 'public, max-age=31536000, immutable'
      : ext === '.html'
        ? 'no-cache'
        : 'public, max-age=86400',
    Vary: 'Accept-Encoding',
    ...extra,
  };
  const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (gzip) headers['Content-Encoding'] = 'gzip';
  else headers['Content-Length'] = stat.size;
  res.writeHead(status, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(filePath);
  stream.on('error', () => res.destroy());
  if (gzip) stream.pipe(createGzip()).pipe(res);
  else stream.pipe(res);
}

// Contact form. POST /api/contact sends the message to the studio inbox through Resend's email API,
// with the visitor as reply-to. Without RESEND_API_KEY it answers 503 and the page offers the
// visitor's mail app instead. Personal data is never logged.
const CONTACT = {
  apiUrl: (process.env.EMAIL_API_URL || 'https://api.resend.com').replace(/\/$/, ''),
  key: process.env.RESEND_API_KEY || '',
  to: process.env.CONTACT_TO || 'info@teamafricaventures.com',
  from: process.env.CONTACT_FROM || 'Team Africa Ventures website <website@teamafricaventures.com>',
  limit: Number(process.env.CONTACT_RATE_LIMIT) || 5, // messages per connection per window
  windowMs: 10 * 60 * 1000,
  maxBytes: 25_000,
};
const ROLES = new Set(['Founder', 'Operator', 'Co-investor']);
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const recentSends = new Map(); // connection -> timestamps

// Railway's proxy appends the visitor's address to X-Forwarded-For, so the last entry is the real one.
function clientKey(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return fwd.length ? fwd[fwd.length - 1] : req.socket.remoteAddress || 'unknown';
}

function overLimit(key) {
  const now = Date.now();
  const recent = (recentSends.get(key) || []).filter((t) => now - t < CONTACT.windowMs);
  recent.push(now);
  recentSends.set(key, recent);
  if (recentSends.size > 5000) {
    for (const [k, v] of recentSends) if (now - v[v.length - 1] > CONTACT.windowMs) recentSends.delete(k);
  }
  return recent.length > CONTACT.limit;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > CONTACT.maxBytes) tooLarge = true;
      else chunks.push(c);
      if (size > CONTACT.maxBytes * 40) req.destroy();
    });
    req.on('end', () => (tooLarge ? reject(Object.assign(new Error('too large'), { status: 413 })) : resolve(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

function contactFields(body) {
  const p = new URLSearchParams(body);
  const get = (k) => String(p.get(k) || '').trim();
  return {
    role: ROLES.has(get('role')) ? get('role') : 'Founder',
    name: get('name').replace(/\s+/g, ' '),
    email: get('email'),
    industry: get('industry').replace(/\s+/g, ' '),
    link: get('link'),
    message: get('message'),
    trap: get('website'),
  };
}

function contactErrors(f) {
  const errors = {};
  if (!f.name || f.name.length > 120) errors.name = 'Add your name so we know who is writing.';
  if (!EMAIL_RE.test(f.email) || f.email.length > 254) errors.email = 'Add an email address we can reply to.';
  if (!f.message || f.message.length > 4000) errors.message = 'Tell us a little about what you want to build.';
  if (f.industry.length > 200) errors.industry = 'Keep the industry to a short phrase.';
  if (f.link && (!/^https?:\/\/\S+$/i.test(f.link) || f.link.length > 500)) errors.link = 'Use a full link that starts with https://';
  return errors;
}

function postEmail(message) {
  return fetch(`${CONTACT.apiUrl}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CONTACT.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(10_000),
  });
}

function contactText(f, replyTo) {
  const lines = [];
  if (!replyTo) {
    lines.push(
      'Note: the reply-to address was refused by the email service, so Reply will not reach the visitor. Write to the address below.',
      '',
    );
  }
  lines.push('New enquiry from the website contact form.', '', `Name: ${f.name}`, `Email: ${f.email}`, `I am a: ${f.role}`);
  if (f.industry) lines.push(`Industry to rebuild: ${f.industry}`);
  if (f.link) lines.push(`Link: ${f.link}`);
  lines.push('', 'Message:', f.message);
  if (replyTo) lines.push('', 'Reply to this email to answer them directly.');
  return lines.join('\n');
}

async function sendContactEmail(f) {
  const message = {
    from: CONTACT.from,
    to: [CONTACT.to],
    subject: `Website enquiry: ${f.role}, ${f.name}`,
  };
  let res = await postEmail({ ...message, reply_to: f.email, text: contactText(f, true) });
  // Resend refuses some addresses as a reply-to (422) that pass the check above (4 Dec 2026). The
  // visitor's address is in the text either way, so send once more without it rather than lose it.
  // Only a 422 is retried, and only once.
  if (res.status === 422) {
    res = await postEmail({ ...message, text: contactText(f, false) });
    if (res.ok) console.log('contact: message sent without reply-to (422)');
  }
  if (!res.ok) throw Object.assign(new Error('email api'), { status: res.status });
}

async function handleContact(req, res) {
  const wantsJson = String(req.headers.accept || '').includes('application/json');
  const reply = (status, body, page) => {
    if (!wantsJson && page) {
      head(res, 303, { Location: page, 'Cache-Control': 'no-store' });
      return res.end();
    }
    head(res, status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const sent = '/contact/sent/';
  const notSent = '/contact/not-sent/';

  const origin = req.headers.origin;
  if (origin) {
    let sameSite = false;
    try {
      sameSite = new URL(origin).host === req.headers.host;
    } catch {}
    if (!sameSite) return reply(403, { error: 'forbidden' });
  }
  if (overLimit(clientKey(req))) return reply(429, { error: 'too_many' }, notSent);

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    return reply(err.status === 413 ? 413 : 400, { error: err.status === 413 ? 'too_large' : 'bad_request' }, notSent);
  }
  const f = contactFields(body);
  if (f.trap) return reply(200, { ok: true }, sent); // a bot filled the hidden field: accept quietly
  const errors = contactErrors(f);
  if (Object.keys(errors).length) return reply(400, { errors }, notSent);
  if (!CONTACT.key) return reply(503, { error: 'not_configured' }, notSent);

  try {
    await sendContactEmail(f);
  } catch (err) {
    console.error(`contact: send failed (${err.status || err.name})`);
    return reply(502, { error: 'send_failed' }, notSent);
  }
  console.log('contact: message sent');
  return reply(200, { ok: true }, sent);
}

const server = createServer((req, res) => {
  // A request line that can't be read as a URL (e.g. "GET http://a:99999/") gets 400. Unhandled, it
  // threw and stopped the whole process (independent review, 5 Dec 2026).
  let url;
  try {
    url = new URL(req.url || '/', 'http://localhost');
  } catch {
    head(res, 400);
    return res.end();
  }
  const path = url.pathname;

  if (path === '/api/contact') {
    if (req.method !== 'POST') {
      head(res, 405, { Allow: 'POST' });
      return res.end();
    }
    handleContact(req, res).catch(() => {
      if (!res.headersSent) head(res, 500);
      res.end();
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    head(res, 405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  if (path === '/healthz') {
    head(res, 200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    return res.end('ok');
  }

  // One address for search engines: the bare domain and the Railway address move permanently to www.
  const host = (req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
  if (movesToCanonical(host)) {
    // HTTPS for this name only: includeSubDomains here would bind every *.teamafricaventures.com
    // host, including any that only work over plain HTTP.
    // An image asked for on the old address is followed from mail apps and other sites too, and the
    // browser checks the resource policy on the redirect as well as on the image.
    const shown = SHOWN_ELSEWHERE.has(extname(path).toLowerCase()) ? { 'Cross-Origin-Resource-Policy': 'cross-origin' } : {};
    head(res, 301, { Location: `${CANONICAL}${path}${url.search}`, 'Strict-Transport-Security': 'max-age=31536000', ...shown });
    return res.end();
  }

  // Crawlers still ask for the conventional sitemap name; ours is the index Astro writes.
  if (path === '/sitemap.xml') {
    head(res, 301, { Location: '/sitemap-index.xml' });
    return res.end();
  }

  const full = fileFor(path);
  if (!full) {
    head(res, 400);
    return res.end();
  }

  if (isFile(full)) return send(req, res, 200, full);

  // /about -> /about/ when a directory index exists. The Location is rebuilt from the cleaned path,
  // so it is always a path on this site: a raw path such as //evil.com/..%2fabout would otherwise
  // send visitors to another site (5 Dec 2026 audit).
  if (!path.endsWith('/') && isFile(join(full, 'index.html'))) {
    const local = full.slice(ROOT.length).split(sep).join('/').replace(/\/+$/, '');
    const location = `${encodeURI(local)}/${url.search}`;
    head(res, 301, { Location: location.startsWith('//') ? '/' : location });
    return res.end();
  }
  if (path.endsWith('/') && isFile(join(full, 'index.html'))) {
    return send(req, res, 200, join(full, 'index.html'));
  }

  const notFound = join(ROOT, '404.html');
  if (existsSync(notFound)) return send(req, res, 404, notFound);
  head(res, 404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`Team Africa Ventures site listening on http://${HOST}:${PORT}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
