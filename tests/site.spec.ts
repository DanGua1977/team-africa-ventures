import { test, expect } from '@playwright/test';

const pages = [
  { path: '/', heading: 'We build AI-first companies.' },
  { path: '/portfolio/', heading: 'The companies we have built and backed.' },
  { path: '/approach/', heading: 'We build inside the company, not beside it.' },
  { path: '/team/', heading: 'Operators first, investors second.' },
  { path: '/contact/', heading: 'Start a build with us.' },
];

for (const p of pages) {
  test(`${p.path} loads with its heading and no horizontal scroll`, async ({ page }) => {
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: p.heading })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('unknown pages return the 404 page', async ({ page }) => {
  const res = await page.goto('/does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'That page is not here.' })).toBeVisible();
});

test('founder path from the home page pre-selects the founder role', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Start here' }).getByRole('link', { name: /Founders/ }).click();
  await expect(page).toHaveURL(/\/contact\/#founders$/);
  await expect(page.getByRole('radio', { name: 'founder' })).toBeChecked();
});

test('operator path pre-selects the operator role', async ({ page }) => {
  await page.goto('/contact/#operators');
  await expect(page.getByRole('radio', { name: 'operator' })).toBeChecked();
});

// The mail-app composer test was retired on 2 Dec 2026: Dan asked for the form to send messages
// itself. Its replacement, with the name check, is in tests/contact.spec.ts.

test('contact email links to the studio inbox', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.getByRole('link', { name: 'info@teamafricaventures.com' }).first()).toHaveAttribute(
    'href',
    /^mailto:info@teamafricaventures\.com/,
  );
});

test('theme toggle switches and remembers the theme', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  const before = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', before === 'true' ? 'false' : 'true');
  await page.goto('/team/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', before === 'true' ? 'light' : 'dark');
});

test('track record shows the current figures', async ({ page }) => {
  await page.goto('/');
  for (const v of ['8', '1,000+', '$50m+', '$250m+']) {
    await expect(page.locator('.ledger dd', { hasText: v }).first()).toBeVisible();
  }
});

test('llms.txt is served for AI assistants', async ({ request }) => {
  const res = await request.get('/llms.txt');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('venture builder');
});

test('portfolio filter shows only exits', async ({ page }) => {
  await page.goto('/portfolio/');
  const rows = page.locator('.index__row');
  const all = await rows.count();
  await page.getByRole('button', { name: /Exits/ }).click();
  const visible = page.locator('.index__row:not([hidden])');
  const exits = await visible.count();
  expect(exits).toBeGreaterThan(0);
  expect(exits).toBeLessThan(all);
  await expect(page.getByRole('button', { name: /Exits/ })).toHaveAttribute('aria-pressed', 'true');
});

test('mobile menu opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'menu button only shows on small screens');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Menu' });
  await toggle.click();
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Portfolio' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Portfolio' })).toBeHidden();
});

test('health check responds', async ({ request }) => {
  const res = await request.get('/healthz');
  expect(res.status()).toBe(200);
  expect(await res.text()).toBe('ok');
});

// The generic-description check was on Daniel's bio, which left the page at his request on 3 Dec 2026.
test('team bios do not name outside businesses', async ({ page }) => {
  await page.goto('/team/');
  await expect(page.locator('main')).not.toContainText('Automaiq');
});

// Daniel asked to be taken off the team page on 3 Dec 2026; this replaces the test that listed
// both partners under Founders.
test('team page shows Wayne Gosling under Founder, titled Partner, and no longer lists Daniel Guasco', async ({ page, request }) => {
  await page.goto('/team/');
  await expect(page.getByRole('heading', { name: 'Founder', exact: true, level: 2 })).toBeVisible();
  const founders = page.getByRole('region', { name: 'Founder', exact: true }).getByRole('listitem');
  await expect(founders).toHaveCount(1);
  await expect(founders.filter({ has: page.getByRole('heading', { name: 'Wayne Gosling' }) }).locator('.person__role')).toHaveText('Partner');
  await expect(page.locator('main')).not.toContainText('Daniel Guasco');
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms).not.toContain('Daniel Guasco');
  expect(llms).toContain('Wayne Gosling, Founder and Partner');
  expect((await request.get('/images/team/daniel.jpg')).status()).toBe(404);
});

test('studio team lists William Chin as Asia Chief of Staff with a summary and his LinkedIn profile', async ({ page }) => {
  await page.goto('/team/');
  const crew = page.getByRole('region', { name: 'A small team, by design.' }).getByRole('listitem');
  const card = crew.filter({ has: page.getByRole('heading', { name: 'William Chin' }) });
  await expect(card).toHaveCount(1);
  await expect(card.locator('.person__role')).toHaveText('Asia Chief of Staff');
  await expect(card.locator('.person__bio')).not.toHaveText('');
  const link = card.getByRole('link', { name: 'William Chin on LinkedIn (opens in a new tab)' });
  await expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/willc111/');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('studio team lists Igor Miazek and Tala Flaifel with a summary and their LinkedIn profiles', async ({ page }) => {
  await page.goto('/team/');
  const crew = page.getByRole('region', { name: 'A small team, by design.' }).getByRole('listitem');
  const people = [
    { name: 'Igor Miazek', url: 'https://www.linkedin.com/in/igormiazek/' },
    { name: 'Tala Flaifel', url: 'https://www.linkedin.com/in/tala-flaifel/' },
  ];
  for (const p of people) {
    const card = crew.filter({ has: page.getByRole('heading', { name: p.name }) });
    await expect(card).toHaveCount(1);
    await expect(card.locator('.person__bio')).not.toHaveText('');
    const link = card.getByRole('link', { name: `${p.name} on LinkedIn (opens in a new tab)` });
    await expect(link).toHaveAttribute('href', p.url);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
});

test('email signature logo is served as a PNG for mail clients', async ({ request }) => {
  const res = await request.get('/email/tav-logo.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('image/png');
});

test('the new signature logo (flat mark and wordmark) is served as a PNG', async ({ request }) => {
  const res = await request.get('/email/tav-logo-v2.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('image/png');
});

test('signature template uses the new logo from the live domain and the brand colours', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../docs/email-signature/template.html', import.meta.url), 'utf8');
  const sig = html.slice(html.indexOf('id="sig-template"'));
  expect(sig).toContain('src="https://www.teamafricaventures.com/email/tav-logo-v2.png"');
  expect(sig).toContain('#282557');
  expect(sig.toUpperCase()).toContain('#EA5B31');
  expect(sig).not.toContain('up.railway.app');
  expect(sig).not.toContain('#F19D69');
});

test('portfolio filter buttons use the sans display face', async ({ page }) => {
  await page.goto('/portfolio/');
  const family = await page.getByRole('button', { name: /Exits/ }).evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('Urbanist');
});

test('track record list pairs each label (dt) before its value (dd)', async ({ page }) => {
  await page.goto('/');
  const firstTags = await page.locator('.ledger > div').evaluateAll((groups) =>
    groups.map((g) => g.firstElementChild?.tagName),
  );
  expect(firstTags.length).toBeGreaterThan(0);
  for (const tag of firstTags) expect(tag).toBe('DT');
});

test('browser theme colour follows light and dark', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')).toHaveAttribute('content', '#ffffff');
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]')).toHaveAttribute('content', '#111030');
  await page.evaluate(() => localStorage.setItem('tav-theme', 'dark'));
  await page.reload();
  for (const meta of await page.locator('meta[name="theme-color"]').all()) {
    await expect(meta).toHaveAttribute('content', '#111030');
  }
});

test('signature template uses absolute https image URLs so mail clients can load them', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../docs/email-signature/template.html', import.meta.url), 'utf8');
  const srcs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  expect(srcs.length).toBeGreaterThan(0);
  for (const src of srcs) expect(src).toMatch(/^https:\/\//);
});

test('Bulbshare is listed as an exit to SMG, and Latimer is gone', async ({ page }) => {
  await page.goto('/portfolio/');
  const row = page.locator('.index__row', { hasText: 'Bulbshare' });
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-exited', 'true');
  await expect(row).toContainText('Acquired by Service Management Group (SMG), 2024');
  await expect(page.locator('main')).not.toContainText('Latimer');
});

test('JinPay is listed as a licence sale to BVNK in 2022', async ({ page }) => {
  await page.goto('/portfolio/');
  const row = page.locator('.index__row', { hasText: 'JinPay' });
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-exited', 'true');
  await expect(row).toContainText('Licences sold to BVNK, 2022');
  await expect(row).toContainText('foreign exchange');
});

// Flat redesign (Dec 2026): bold flat mark, navy and ember, one sans face, sentence-case controls.

test('the mark is flat: a solid ember seed and no gradients', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('svg linearGradient, svg radialGradient')).toHaveCount(0);
  const seed = page.locator('.site-header .mark__seed');
  await expect(seed).toHaveCount(1);
  expect(await seed.evaluate((el) => getComputedStyle(el).fill)).toBe('rgb(234, 91, 49)');
});

test('favicon is the flat mark', async ({ request }) => {
  const svg = await (await request.get('/favicon.svg')).text();
  expect(svg).not.toContain('Gradient');
  expect(svg.toLowerCase()).toContain('#ea5b31');
});

test('home hero offers one action to start a build and one to see the companies', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.hero');
  await expect(hero.getByRole('link', { name: 'Build with us' })).toHaveAttribute('href', '/contact/#founders');
  await expect(hero.getByRole('link', { name: 'See the companies' })).toHaveAttribute('href', '/portfolio/');
});

test('home record names the acquirers', async ({ page }) => {
  await page.goto('/');
  const record = page.getByRole('region', { name: 'The record so far' });
  for (const name of ['Groupon', 'Naspers', 'Campaign Monitor', 'Massmart', 'SMG']) {
    await expect(record).toContainText(name);
  }
  // JinPay closed and its licences were sold to BVNK: BVNK did not buy one of our companies.
  await expect(record.locator('.buyers__sentence')).not.toContainText('BVNK');
});

test('home lists the exits with their outcomes', async ({ page }) => {
  await page.goto('/');
  const companies = page.getByRole('region', { name: 'Companies' });
  await expect(companies.getByRole('listitem').filter({ hasText: 'Twangoo' })).toContainText('Acquired by Groupon');
  await expect(companies.getByRole('listitem').filter({ hasText: 'Bulbshare' })).toContainText('Acquired by Service Management Group');
  await expect(companies.getByRole('listitem').filter({ hasText: 'JinPay' })).toContainText('Licences sold to BVNK, 2022');
  await expect(companies.getByRole('link', { name: 'All companies' })).toHaveAttribute('href', '/portfolio/');
});

test('home shows how we build as three ordered steps', async ({ page }) => {
  await page.goto('/');
  const steps = page.getByRole('region', { name: 'How we build' }).locator('ol > li');
  await expect(steps).toHaveCount(3);
  await expect(steps.getByRole('heading', { level: 3 })).toHaveText(['Build', 'Back', 'Scale']);
});

test('home closes with the start-here paths on the ember band', async ({ page }) => {
  await page.goto('/');
  const band = page.locator('section', { has: page.getByRole('navigation', { name: 'Start here' }) });
  expect(await band.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(234, 91, 49)');
  await expect(band.getByRole('link', { name: /Operators/ })).toHaveAttribute('href', '/contact/#operators');
});

test('reading text uses the same sans face as the headings', async ({ page }) => {
  await page.goto('/approach/');
  const family = await page.locator('main .lede').first().evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('Urbanist');
});

test('navigation and buttons are sentence case, not capitals', async ({ page, isMobile }) => {
  await page.goto('/portfolio/');
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Team' });
  expect(await nav.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none');
  const button = page.getByRole('button', { name: /Exits/ });
  expect(await button.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none');
});

test('the hero mark animates once, and not at all with reduced motion', async ({ page }) => {
  await page.goto('/');
  const seed = page.locator('.hero .mark__seed');
  expect(await seed.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await seed.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

// Motion (Dec 2026): the pages move, but only for readers who allow motion, and never hide content
// from readers without JavaScript.

test('the hero mark draws its lines before the seed appears', async ({ page }) => {
  await page.goto('/');
  for (const part of ['.mark__founder', '.mark__partner']) {
    const name = await page.locator(`.hero ${part}`).evaluate((el) => getComputedStyle(el).animationName);
    expect(name).not.toBe('none');
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const still = await page.locator('.hero .mark__founder').evaluate((el) => getComputedStyle(el).animationName);
  expect(still).toBe('none');
});

test('page titles rise into place on load', async ({ page }) => {
  for (const path of ['/', '/approach/']) {
    await page.goto(path);
    const name = await page.locator('h1').evaluate((el) => getComputedStyle(el).animationName);
    expect(name).not.toBe('none');
  }
});

test('sections below the fold reveal as they scroll into view', async ({ page }) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { name: 'Companies', exact: true });
  await expect(heading).toHaveAttribute('data-reveal', '');
  await expect(heading).not.toHaveClass(/is-in/);
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveClass(/is-in/);
});

test('with reduced motion nothing is hidden and nothing waits to be revealed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-reveal]')).toHaveCount(0);
  const title = await page.locator('h1').evaluate((el) => getComputedStyle(el).animationName);
  expect(title).toBe('none');
});

test('without JavaScript every section is visible straight away', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  const heading = page.getByRole('heading', { name: 'Companies', exact: true });
  const style = await heading.evaluate((el) => {
    const s = getComputedStyle(el);
    return { opacity: s.opacity, clip: s.clipPath, transform: s.transform };
  });
  expect(style).toEqual({ opacity: '1', clip: 'none', transform: 'none' });
  await context.close();
});

test('record figures count up when they scroll into view and land on the real values', async ({ page }) => {
  await page.goto('/');
  const figures = page.locator('.ledger dd');
  await figures.first().scrollIntoViewIfNeeded();
  await expect(figures.last()).toHaveAttribute('data-counted', 'done');
  await expect(figures).toHaveText(['18', '8', '1,000+', '$50m+', '$250m+']);
});

test('record figures do not count for readers who prefer reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const figures = page.locator('.ledger dd');
  await figures.first().scrollIntoViewIfNeeded();
  await expect(figures).toHaveText(['18', '8', '1,000+', '$50m+', '$250m+']);
  await expect(page.locator('.ledger dd[data-counted]')).toHaveCount(0);
});

test('buyers scroll past in a band that can be paused, and screen readers get one plain sentence', async ({ page }) => {
  await page.goto('/');
  const band = page.locator('.marquee');
  await expect(band).toHaveAttribute('aria-hidden', 'true');
  const track = band.locator('.marquee__track');
  expect(await track.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none');
  const pause = page.getByRole('button', { name: 'Pause the moving names' });
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  expect(await track.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused');
  await expect(page.locator('.buyers__sentence')).toContainText('Our companies have been bought by Groupon');
});

test('the moving band is replaced by the plain sentence under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.marquee')).toBeHidden();
  await expect(page.locator('.buyers__names')).toBeVisible();
});

// Buyer logos (Dec 2026): served by Logo.dev when a publishable key is set at build time.
// Tests never call Logo.dev: the test build has no key, so the band shows names.

test('Massmart is shown as part of Walmart wherever WumDrop\'s sale is described', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.buyers__sentence')).toContainText('Massmart (Walmart)');
  await page.goto('/portfolio/');
  await expect(page.locator('.index__row', { hasText: 'WumDrop' })).toContainText('Acquired by Massmart (Walmart)');
});

test('the Logo.dev credit is not shown in the record band', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.marquee__controls a')).toHaveCount(0);
});

test('the security policy allows logo images from Logo.dev and nothing else new', async ({ request }) => {
  const csp = (await request.get('/')).headers()['content-security-policy'];
  expect(csp).toContain("img-src 'self' data: https://img.logo.dev");
  expect(csp).toContain("default-src 'self'");
});

test('without a Logo.dev key the buyers band shows names and no Logo.dev credit', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.marquee img')).toHaveCount(0);
  await expect(page.locator('.marquee__item').first()).toHaveText('Groupon');
  await expect(page.getByRole('link', { name: /Logo\.dev/ })).toHaveCount(0);
});

test('approach looks for fragmented markets and names the verticals we build in', async ({ page }) => {
  await page.goto('/approach/');
  const criteria = page.locator('section', { has: page.getByRole('heading', { name: 'Seven things we look for.' }) });
  await expect(criteria.getByRole('heading', { level: 3, name: 'Fragmented service markets' })).toBeVisible();
  await expect(criteria.getByRole('heading', { level: 3 })).toHaveCount(7);
  await expect(page.getByText('Large service markets')).toHaveCount(0);
  await expect(page.locator('.stage-row').first()).toContainText('Is this market fragmented, with no dominant player?');
  const focus = page.locator('.glance__row', { hasText: 'Focus areas' });
  await expect(focus).toContainText('E-commerce and deals, Insurance administration, SME finance, Last-mile delivery');
  await expect(focus).not.toContainText('Back-office services');
});

test('approach treats distribution as a gate, not an introduction', async ({ page }) => {
  await page.goto('/approach/');
  const stages = page.locator('.stage-row');
  await expect(stages.nth(0)).toContainText('Which channel reaches these buyers that incumbents ignore, and what does a customer cost through it?');
  await expect(stages.nth(1)).toContainText('Sit with buyers in the market before writing any code.');
  const commit = page.locator('section', { has: page.getByRole('heading', { name: 'More than a cheque, from the first day.' }) });
  await expect(commit).toContainText('We build the first sales channel with you.');
  await expect(commit).toContainText('scale only once a customer pays back');
  await expect(commit).not.toContainText('Introductions to first customers');
});

test('the footer links to our LinkedIn page and Crunchbase profile on every page', async ({ page }) => {
  for (const path of ['/', '/approach/', '/portfolio/', '/team/', '/contact/']) {
    await page.goto(path);
    const profiles = page.getByRole('navigation', { name: 'Team Africa Ventures elsewhere' });
    await expect(profiles.getByRole('heading', { name: 'Find us on' })).toBeVisible();
    const linkedin = profiles.getByRole('link', { name: /^LinkedIn/ });
    await expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com/company/team-africa-ventures/');
    await expect(linkedin).toHaveAttribute('target', '_blank');
    await expect(linkedin).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(linkedin).toContainText('(opens in a new tab)');
    await expect(profiles.getByRole('link', { name: /^Crunchbase/ })).toHaveAttribute(
      'href',
      'https://www.crunchbase.com/organization/team-africa-ventures',
    );
    await expect(profiles.getByRole('link')).toHaveCount(2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
