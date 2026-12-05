// /llms.txt is the short summary AI assistants read first. It is built from the same data files as
// the pages, so it can't drift from the site again (it still named the old focus areas on 5 Dec 2026).
import { test, expect } from '@playwright/test';
import { focusAreas } from '../src/data/approach';
import { founders, team } from '../src/data/team';
import { stats } from '../src/data/site';

const llms = async (request: import('@playwright/test').APIRequestContext) => (await request.get('/llms.txt')).text();

test('llms.txt names the same focus areas as the approach page', async ({ page, request }) => {
  await page.goto('/approach/');
  const text = await llms(request);
  for (const area of focusAreas) {
    await expect(page.locator('main')).toContainText(area.title);
    expect(text).toContain(area.title);
  }
});

test('llms.txt lists everyone shown on the team page, with their role', async ({ page, request }) => {
  await page.goto('/team/');
  const text = await llms(request);
  for (const person of [...founders, ...team]) {
    await expect(page.locator('main')).toContainText(person.name);
    expect(text).toContain(`${person.name}, `);
    expect(text).toContain(person.role);
  }
});

test('llms.txt gives every record figure shown on the home page', async ({ page, request }) => {
  await page.goto('/');
  const text = await llms(request);
  for (const stat of stats) {
    await expect(page.locator('main')).toContainText(stat.value);
    expect(text).toContain(stat.value);
  }
});
