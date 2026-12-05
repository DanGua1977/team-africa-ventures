// A stricter stand-in for the Resend email API, for the cases where Resend refuses a message.
// Like Resend, it answers 422 when it will not accept the reply-to address: here, any reply_to
// containing "reject-reply-to". A subject containing "Reject All" is refused whatever is sent, and one
// containing "Server Error" gets a 500, which must not be retried.
// Records every accepted send (GET /sent) and every attempt with its subject (GET /attempts).
import { createServer } from 'node:http';

const sent = [];
const attempts = [];
const refuse = (res, message) => {
  res.writeHead(422, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ statusCode: 422, name: 'validation_error', message }));
};

createServer((req, res) => {
  if (req.url === '/healthz') return res.end('ok');
  if (req.method === 'GET' && (req.url === '/sent' || req.url === '/attempts')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(req.url === '/sent' ? sent : attempts));
  }
  if (req.method === 'POST' && req.url === '/emails') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const payload = JSON.parse(body || '{}');
      attempts.push({ subject: payload.subject, replyTo: payload.reply_to ?? null });
      if (/Reject All/.test(payload.subject || '')) return refuse(res, 'The message was refused.');
      if (/Server Error/.test(payload.subject || '')) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        return res.end('{"message":"stub failure"}');
      }
      if (/reject-reply-to/.test(String(payload.reply_to || ''))) return refuse(res, 'Invalid `reply_to` field.');
      sent.push({ auth: req.headers.authorization, payload });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: `strict-${sent.length}` }));
    });
    return;
  }
  res.writeHead(404);
  res.end();
}).listen(Number(process.env.STUB_PORT) || 4398, '127.0.0.1');
