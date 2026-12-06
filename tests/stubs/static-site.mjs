// Serves a built copy of the site from a folder, for tests only. The insights tests build the site a
// second time from tests/fixtures/insights into dist-fixtures and serve it here on 4325, so published
// pieces can be tested before any real piece is live. Production is served by server.mjs, never this.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const ROOT = resolve(process.env.SITE_DIR || 'dist-fixtures');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

async function find(url) {
  let path;
  try {
    path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
  let full = join(ROOT, normalize(path));
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null; // path traversal guard
  try {
    if ((await stat(full)).isDirectory()) full = join(full, 'index.html');
    await stat(full);
    return full;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  if (req.url === '/healthz') return res.end('ok');
  const file = await find(req.url || '/');
  if (!file) {
    const page = await readFile(join(ROOT, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    return res.end(page);
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(Number(process.env.PORT) || 4325, '127.0.0.1');
