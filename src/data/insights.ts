// Helpers for the insights pieces (src/content/insights). Pages, the menu, the insights sitemap and the
// AI text files all read published pieces through publishedInsights(), so a draft can't leak through one
// of them. Drafts show only in `npm run dev`, for previewing.
import { getCollection, type CollectionEntry } from 'astro:content';
import { nav } from './site';

export type Insight = CollectionEntry<'insights'>;

/** Pieces the public can see, newest first. */
export async function publishedInsights(): Promise<Insight[]> {
  const pieces = await getCollection('insights', ({ data }) => import.meta.env.DEV || !data.draft);
  return pieces.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** The site's pages, for the header menu and the footer. Insights joins, before Contact, only once a
 * piece is published. */
export async function menu() {
  return (await publishedInsights()).length
    ? [...nav.slice(0, -1), { href: '/insights/', label: 'Insights' }, ...nav.slice(-1)]
    : nav;
}

export const insightPath = (piece: Insight) => `/insights/${piece.id}/`;

/** 5 January 2026: South African English uses the British date style. */
export const longDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 2026-01-05, for datetime attributes, structured data and the sitemap. */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
