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
};
