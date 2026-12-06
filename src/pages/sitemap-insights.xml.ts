// The insights sitemap: the insights page and each published piece, dated by publication. Listed in
// sitemap-index.xml only once a piece is published (astro.config.mjs).
import type { APIRoute } from 'astro';
import { site as siteData } from '../data/site';
import { insightPath, isoDate, publishedInsights } from '../data/insights';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? siteData.url;
  const pieces = await publishedInsights();
  const url = (path: string, date?: Date) =>
    `<url><loc>${new URL(path, base).toString()}</loc>${date ? `<lastmod>${isoDate(date)}</lastmod>` : ''}</url>`;
  const urls = pieces.length ? [url('/insights/', pieces[0].data.date), ...pieces.map((p) => url(insightPath(p), p.data.date))] : [];
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
