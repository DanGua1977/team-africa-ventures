// The contact form sends messages from the site (Dec 2026). Email goes through a local stand-in
// for the Resend API (tests/stubs/email-api.mjs); tests never call the real service.
import { test, expect, type APIRequestContext } from '@playwright/test';

const STUB = 'http://127.0.0.1:4399';
const NO_KEY = 'http://127.0.0.1:4323';
const uid = () => Math.random().toString(36).slice(2, 8);
const json = { Accept: 'application/json' };

async function sentFor(request: APIRequestContext, token: string) {
  const all: Array<{ auth: string; payload: Record<string, unknown> }> = await (await request.get(`${STUB}/sent`)).json();
  return all.filter((m) => JSON.stringify(m.payload).includes(token));
}

test('the contact form sends the message from the site and confirms it', async ({ page, request }) => {
  const name = `Ada ${uid()}`;
  await page.goto('/contact/#operators');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Your email').fill('ada@example.com');
  await page.getByLabel('Which service industry would you rebuild?').fill('Insurance claims');
  await page.getByLabel(/Link to a deck/).fill('https://example.com/deck');
  await page.getByLabel('What should we know?').fill('I ran claims operations for ten years.');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByRole('heading', { name: 'Thanks. Your message is with us.' })).toBeVisible();
  await expect(page.getByText('We will reply to ada@example.com.')).toBeVisible();

  const [mail] = await sentFor(request, name);
  expect(mail.auth).toBe('Bearer test-key');
  expect(mail.payload.to).toEqual(['info@teamafricaventures.com']);
  expect(mail.payload.reply_to).toBe('ada@example.com');
  expect(mail.payload.from).toBe('Team Africa Ventures website <website@teamafricaventures.com>');
  expect(mail.payload.subject).toBe(`Website enquiry: Operator, ${name}`);
  for (const s of ['ada@example.com', 'Insurance claims', 'https://example.com/deck', 'I ran claims operations for ten years.']) {
    expect(mail.payload.text).toContain(s);
  }
});

test('the form asks for a name, an email to reply to and a message before sending', async ({ page }) => {
  await page.goto('/contact/');
  await page.getByLabel('Your email').fill('not-an-email');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Add your name so we know who is writing.')).toBeVisible();
  await expect(page.getByText('Add an email address we can reply to.')).toBeVisible();
  await expect(page.getByText('Tell us a little about what you want to build.')).toBeVisible();
  await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Your name')).toBeFocused();
});

test('if sending fails, the visitor keeps their text and gets the address and an email-app option', async ({ page }) => {
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill(`Fail Test ${uid()}`);
  await page.getByLabel('Your email').fill('f@example.com');
  await page.getByLabel('What should we know?').fill('Keep this text');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('alert')).toContainText('Your message did not send.');
  await expect(page.getByLabel('What should we know?')).toHaveValue('Keep this text');
  await expect(page.getByRole('alert').getByRole('link', { name: 'Open in my email app' })).toHaveAttribute(
    'href',
    /^mailto:info@teamafricaventures\.com\?subject=/,
  );
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form still sends and shows a confirmation page', async ({ page, request }) => {
    const name = `NoScript ${uid()}`;
    await page.goto('/contact/');
    await page.getByLabel('Your name').fill(name);
    await page.getByLabel('Your email').fill('n@example.com');
    await page.getByLabel('What should we know?').fill('Sent without scripts.');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page).toHaveURL(/\/contact\/sent\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Thanks. Your message is with us.' })).toBeVisible();
    expect(await sentFor(request, name)).toHaveLength(1);
  });

  test('a failed send lands on a page with the address to write to', async ({ page }) => {
    await page.goto('/contact/');
    await page.getByLabel('Your name').fill(`Fail Test ${uid()}`);
    await page.getByLabel('Your email').fill('n@example.com');
    await page.getByLabel('What should we know?').fill('This one fails.');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page).toHaveURL(/\/contact\/not-sent\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Your message did not send.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'info@teamafricaventures.com' }).first()).toHaveAttribute(
      'href',
      /^mailto:info@teamafricaventures\.com/,
    );
  });
});

const valid = { role: 'Founder', name: 'Api Test', email: 'a@example.com', message: 'Hello' };

test('the contact endpoint rejects missing fields and says which', async ({ request }) => {
  const res = await request.post('/api/contact', { form: { role: 'Founder', name: '', email: 'nope', message: '' }, headers: json });
  expect(res.status()).toBe(400);
  expect(Object.keys((await res.json()).errors).sort()).toEqual(['email', 'message', 'name']);
});

test('a filled hidden trap field is accepted quietly and nothing is sent', async ({ request }) => {
  const name = `Trap ${uid()}`;
  const res = await request.post('/api/contact', { form: { ...valid, name, website: 'http://spam.example' }, headers: json });
  expect(res.status()).toBe(200);
  expect(await sentFor(request, name)).toHaveLength(0);
});

test('posts from another website are refused', async ({ request }) => {
  const res = await request.post('/api/contact', { form: valid, headers: { ...json, Origin: 'https://evil.example' } });
  expect(res.status()).toBe(403);
});

test('oversized messages are refused', async ({ request }) => {
  const res = await request.post('/api/contact', { form: { ...valid, message: 'x'.repeat(30_000) }, headers: json });
  expect(res.status()).toBe(413);
});

test('without an email key the endpoint says it is not set up', async ({ request }) => {
  const res = await request.post(`${NO_KEY}/api/contact`, {
    form: valid,
    headers: { ...json, 'X-Forwarded-For': `10.9.${Math.floor(Math.random() * 250)}.1` },
  });
  expect(res.status()).toBe(503);
  expect((await res.json()).error).toBe('not_configured');
});

test('one connection cannot send more than the limit', async ({ request }, info) => {
  const ip = `10.${info.project.name === 'mobile' ? 2 : 1}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  const post = () => request.post(`${NO_KEY}/api/contact`, { form: valid, headers: { ...json, 'X-Forwarded-For': ip } });
  for (let i = 0; i < 3; i++) expect((await post()).status()).not.toBe(429);
  expect((await post()).status()).toBe(429);
});

test('the confirmation pages stay out of search results', async ({ page }) => {
  for (const path of ['/contact/sent/', '/contact/not-sent/']) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test('after sending, the confirmation replaces the form', async ({ page }) => {
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill(`Grace ${uid()}`);
  await page.getByLabel('Your email').fill('g@example.com');
  await page.getByLabel('What should we know?').fill('Hello');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Thanks. Your message is with us.' })).toBeVisible();
  await expect(page.locator('#compose-form')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Send message' })).toBeHidden();
});
