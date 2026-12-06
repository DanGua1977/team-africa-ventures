// The short summary for AI assistants (/llms.txt), built from the same data files as the pages so
// it can't drift from the site. It replaced a hand-written file on 5 Dec 2026, which still named the
// old focus areas and only one person. The full text is /llms-full.txt.
import type { APIRoute } from 'astro';
import { site, stats, acquirers, profiles } from '../data/site';
import { profile, focusAreas, bestFor } from '../data/approach';
import { exits } from '../data/portfolio';
import { founders, team } from '../data/team';
import { insightPath, isoDate, publishedInsights } from '../data/insights';

const lines = (items: string[]) => items.map((i) => `- ${i}`).join('\n');

export const GET: APIRoute = async () => {
  const people = [
    ...founders.map((p) => `${p.name}, Founder and ${p.role}`),
    ...team.map((p) => `${p.name}, ${p.role}`),
  ];

  // Published insights pieces, newest first. Nothing is added while none is published.
  const pieces = await publishedInsights();
  const insights = pieces.length
    ? `\n## Insights\n${lines(
        pieces.map((p) => `[${p.data.title}](${site.url}${insightPath(p)}): ${p.data.description} (${p.data.author}, ${isoDate(p.data.date)})`),
      )}\n`
    : '';

  const body = `# ${site.name}

> ${site.description}

## What ${site.shortName} does
${lines(profile.filter((p) => p.term !== 'Track record').map((p) => `${p.term}: ${p.detail}`))}
- Focus areas: ${focusAreas.map((f) => f.title).join(', ')}.
- Best for: ${bestFor.map((b) => b.replace(/\.$/, '')).join('; ')}.

## Track record
${lines(stats.map((s) => `${s.value} ${s.label.toLowerCase()}`))}
- Our companies have been bought by ${acquirers.join(', ')}.
${lines(exits.map((c) => `${c.name}: ${c.outcome ?? 'exited'}${c.summary ? `. ${c.summary}` : ''}`))}

## People
${lines(people)}

## Full text
- [Everything on the site as plain text](${site.url}/llms-full.txt)

## Pages
- [How we build](${site.url}/approach/): model, commitments, process, criteria
- [Portfolio](${site.url}/portfolio/): companies built and backed, with outcomes
- [Team](${site.url}/team/)
- [Contact](${site.url}/contact/): ${site.email}${pieces.length ? `\n- [Insights](${site.url}/insights/): weekly pieces on building AI-first companies` : ''}
${insights}
## Profiles
${lines(profiles.map((p) => `[${p.name}](${p.url})`))}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
