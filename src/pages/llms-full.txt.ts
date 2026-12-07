// The whole site as plain text for AI assistants, built from the same data files as the pages,
// so it can never say something the site does not.
import type { APIRoute } from 'astro';
import { site, stats, acquirers, audiences, profiles } from '../data/site';
import { thesis, profile, focusAreas, commitments, stages, criteria } from '../data/approach';
import { portfolio } from '../data/portfolio';
import { founders, team } from '../data/team';
import { insightPath, isoDate, longDate, publishedInsights } from '../data/insights';

const lines = (items: string[]) => items.map((i) => `- ${i}`).join('\n');

export const GET: APIRoute = async () => {
  const people = [...founders, ...team].map(
    (p) => `${p.name}, ${p.role}${p.linkedin ? ` (${p.linkedin})` : ''}: ${p.bio.join(' ')}`,
  );
  const companies = portfolio.map((c) => {
    const parts = [c.name];
    if (c.sector) parts.push(c.sector);
    if (c.role) parts.push(`TAV role: ${c.role}`);
    if (c.started) parts.push(`started ${c.started}`);
    if (c.outcome) parts.push(c.outcome);
    return `${parts.join('; ')}${c.summary ? `. ${c.summary}` : ''}`;
  });

  // Published insights pieces in full, newest first. Nothing is added while none is published.
  const pieces = await publishedInsights();
  const insights = pieces.length
    ? `\n## Insights\n\n${pieces
        .map(
          (p) =>
            `### ${p.data.title}\nBy ${p.data.author}, ${longDate(p.data.date)} (${isoDate(p.data.date)}). ${site.url}${insightPath(p)}\n\n${(p.body ?? '').trim()}\n`,
        )
        .join('\n')}`
    : '';

  const body = `# ${site.name}

> ${site.description}

Website: ${site.url}
Email: ${site.email}
Location: ${site.locations.map((l) => l.city).join(' · ')}
${profiles.map((p) => `${p.name}: ${p.url}`).join('\n')}

## Thesis
${thesis.statement}

${lines(thesis.principles.map((p) => `${p.title}: ${p.body}`))}

## At a glance
${lines(profile.map((p) => `${p.term}: ${p.detail}`))}

## Where we focus
${lines(focusAreas.map((f) => `${f.title}: ${f.body}`))}

## What we commit
${lines(commitments.map((c) => `${c.title}: ${c.body}`))}

## How we build
${lines(stages.map((s) => `${s.title}: ${s.summary}`))}

## What we look for
${lines(criteria.map((c) => `${c.title}: ${c.body}`))}

## Track record
${lines(stats.map((s) => `${s.value} ${s.label.toLowerCase()}`))}
- Our companies have been bought by ${acquirers.join(', ')}.

## Portfolio
${lines(companies)}

## People
${lines(people)}

## Work with us
${lines(audiences.map((a) => `${a.who}: ${a.line} ${site.url}/contact/#${a.id}`))}
${insights}`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
