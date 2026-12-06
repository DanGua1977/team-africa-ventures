// Insights: the weekly pieces, one markdown file each in src/content/insights (see docs/INSIGHTS.md).
// A piece is public only once `draft: true` is removed. The tests build a second copy of the site from
// tests/fixtures/insights by setting INSIGHTS_DIR, so the published case is tested before anything is live.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const PILLARS = ['Thesis', 'Build log', "Operator's ledger", 'Build list'] as const;

const insights = defineCollection({
  loader: glob({ pattern: '*.md', base: process.env.INSIGHTS_DIR || './src/content/insights' }),
  schema: z.object({
    title: z.string().min(10).max(90),
    // Search engines cut descriptions after about 160 characters.
    description: z.string().min(60).max(160),
    date: z.coerce.date(),
    author: z.string().min(3),
    pillar: z.enum(PILLARS),
    draft: z.boolean().default(false),
    // The same piece on LinkedIn, added once it is posted there.
    linkedin: z.url().optional(),
  }),
});

export const collections = { insights };
