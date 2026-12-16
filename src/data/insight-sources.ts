// Sources for the outside figures, quotes and company claims in the insights pieces
// (src/content/insights). Each piece links these in its text; this list keeps them checkable in one place.
export type InsightSource = { claim: string; url: string; source: string };

export const insightSources: Record<string, InsightSource[]> = {
  'one-person-billion-dollar-company': [
    {
      claim: 'Sam Altman told Alexis Ohanian that tech CEOs had a betting pool on the first one-person billion-dollar company (early 2024)',
      url: 'https://fortune.com/2024/02/04/sam-altman-one-person-unicorn-silicon-valley-founder-myth/',
      source: 'Fortune, 4 Feb 2024',
    },
    {
      claim: 'Dario Amodei answered "2026" when asked when the first one-person billion-dollar company would appear (May 2025)',
      url: 'https://feeds2.benzinga.com/tech/25/05/45602384/jeff-bezos-backed-anthropics-ceo-says-the-first-billion-dollar-company-staffed-by-one-person-will-appear-nex',
      source: 'Benzinga, report of Code with Claude, May 2025',
    },
    {
      claim: 'Medvi: one founder, $20,000 to start, $401 million in sales in its first full year, two employees, on track for $1.8 billion in 2026',
      url: 'https://www.thestar.com.my/tech/tech-news/2026/04/11/how-ai-helped-1-man-and-his-brother-build-a-us18-billion-company',
      source: 'The New York Times (Erin Griffith), 2 Apr 2026, syndicated by The Star',
    },
    {
      claim: 'FDA warning letter (Feb 2026), ads that appeared to use invented doctors and altered patient photos, founder blamed affiliates',
      url: 'https://futurism.com/artificial-intelligence/new-york-times-medvi-ai-glp1s',
      source: 'Futurism, 6 Apr 2026',
    },
    {
      claim: 'For every dollar spent on software, six are spent on services',
      url: 'https://sequoiacap.com/article/services-the-new-software',
      source: 'Julien Bek, Sequoia, "Services: the new software", 5 Mar 2026',
    },
    {
      claim: 'US service industries generate more than $6 trillion a year, against a software market of about $370 billion',
      url: 'https://www.generalcatalyst.com/stories/the-future-of-services',
      source: 'General Catalyst, "The future of services", 28 Aug 2025',
    },
    {
      claim: 'Greg Isenberg: "the first AI-native insurance company will be 50 people and outperform carriers with 50,000" and "the most asymmetric window i\'ve ever seen in business"',
      url: 'https://x.com/gregisenberg/status/2025269199157825928',
      source: 'Greg Isenberg on X, 21 Feb 2026',
    },
  ],
  'a16z-big-ideas-2027': [
    {
      claim: 'Fabrizio Serafini (a16z Apps): most AI applications rely on prompts, skill files and fixed logic, so the same mistakes repeat; prediction of the self-improving harness, where failures become regression tests and new evals',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
    {
      claim: 'Seema Amble (a16z Apps): every team operates like engineering; it starts with areas that can be scored; teams can try 1000x more ideas',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
    {
      claim: 'Angela Strange and James da Costa (a16z Apps): an insurer with 50 years of claims, decisions and judgment has something no lab can replicate; enterprises will take back ownership of their intelligence and need vertically focused startup partners',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
    {
      claim: 'Jess Leão (a16z American Dynamism): cost down everything; question every requirement, delete parts, commit to enough volume for the learning curve',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
    {
      claim: 'Shangda Xu (a16z Growth): if a working prototype is cheaper, a product for a few hundred customers can suddenly make sense',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
    {
      claim: 'Troy Kirwin (a16z Speedrun): bits are the wedge, atoms are the prize; vertical startups sold software, then knowledge work, next the machines that do the physical work',
      url: 'https://www.a16z.news/p/big-ideas-2027-part-1',
      source: 'a16z New Media, "Big Ideas 2027: Part 1", 16 Dec 2026',
    },
  ],
};
