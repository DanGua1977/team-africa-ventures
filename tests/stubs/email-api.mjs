// A stand-in for the Resend email API, so tests never call the real service.
// Records every send; GET /sent lists them. A subject containing "Fail Test" gets a 500.
import { createServer } from 'node:http';

const sent = [];
createServer((req, res) => {
  if (req.url === '/healthz') return res.end('ok');
  if (req.method === 'GET' && req.url === '/sent') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(sent));
  }
  if (req.method === 'POST' && req.url === '/emails') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const payload = JSON.parse(body || '{}');
      if (/Fail Test/.test(payload.subject || '')) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        return res.end('{"message":"stub failure"}');
      }
      sent.push({ auth: req.headers.authorization, payload });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: `stub-${sent.length}` }));
    });
    return;
  }
  res.writeHead(404);
  res.end();
}).listen(Number(process.env.STUB_PORT) || 4399, '127.0.0.1');
