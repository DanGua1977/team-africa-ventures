// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_URL || 'https://www.teamafricaventures.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: (page) => !/\/(404|contact\/sent|contact\/not-sent)\/?$/.test(page) && !page.endsWith('.txt'), lastmod: new Date() })],
});
