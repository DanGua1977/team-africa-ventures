// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const site = process.env.SITE_URL || 'https://www.teamafricaventures.com';

// The tests build a second copy of the site from fixture pieces (INSIGHTS_DIR); it keeps its own cache
// so it can't mix with the real build.
const insightsDir = process.env.INSIGHTS_DIR || './src/content/insights';

/** True once any piece in the insights folder is published, that is, not marked `draft: true`. */
function hasPublishedInsights() {
  try {
    return readdirSync(insightsDir)
      .filter((file) => file.endsWith('.md'))
      .some((file) => {
        const front = readFileSync(join(insightsDir, file), 'utf8').split(/^---\s*$/m)[1] ?? '';
        return !/^draft:\s*true\s*$/m.test(front);
      });
  } catch {
    return false;
  }
}

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  ...(process.env.INSIGHTS_DIR ? { cacheDir: './node_modules/.astro-insights-fixtures' } : {}),
  integrations: [
    sitemap({
      // Insights pages are listed in their own sitemap (src/pages/sitemap-insights.xml.ts), dated by
      // publication, and only once something is published. The main sitemap keeps the five pages.
      filter: (page) =>
        !/\/(404|contact\/sent|contact\/not-sent)\/?$/.test(page) &&
        !page.endsWith('.txt') &&
        !page.endsWith('.xml') &&
        !/\/insights(\/|$)/.test(page),
      customSitemaps: hasPublishedInsights() ? [`${site}/sitemap-insights.xml`] : [],
      lastmod: new Date(),
    }),
  ],
});
