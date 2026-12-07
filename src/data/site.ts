// Site-wide facts. Every figure carries its source so it can be checked.
// Anything marked ⚠ VERIFY is unconfirmed — owner: Dan.

export const site = {
  name: 'Team Africa Ventures',
  shortName: 'TAV',
  url: 'https://www.teamafricaventures.com',
  email: 'info@teamafricaventures.com', // source: live site footer
  locations: [
    { city: 'Cape Town, South Africa', countryCode: 'ZA' }, // source: live site
    { city: 'Como, Italy', countryCode: 'IT' }, // source: Dan, 7 Dec 2026 — "Add Como, Italy as another location for TAV"
  ],
  description:
    'Team Africa Ventures is an operator-led venture studio in Cape Town, building AI-first companies with founders to replace manual service businesses worldwide.',
};

// TAV's profiles on other sites, shown in the footer and named in structured data (`sameAs`) so
// search engines tie them to this site. Only profiles TAV controls and has brought up to date are
// listed. Dealroom is left out until the profile is claimed: it still carries the old "early stage
// investment fund" description (see docs/OPEN_QUESTIONS.md). TAV has no X or Facebook profile.
export const profiles: Array<{ name: string; url: string; source: string }> = [
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/company/team-africa-ventures/',
    source: 'TAV company page; Dan is an admin. New logo, banner and About live since 2 Dec 2026.',
  },
  {
    name: 'Crunchbase',
    url: 'https://www.crunchbase.com/organization/team-africa-ventures',
    source: 'TAV organisation profile; logo, description, website and email updated 5 Dec 2026.',
  },
];

export const nav = [
  { href: '/approach/', label: 'How we build' },
  { href: '/portfolio/', label: 'Portfolio' },
  { href: '/team/', label: 'Team' },
  { href: '/contact/', label: 'Contact' },
];

export type Stat = { value: string; label: string; source: string; verify?: string };

// Track record. Source: Dan, 24 Nov 2026, unless noted.
export const stats: Stat[] = [
  {
    value: '18',
    label: 'Companies built or backed',
    source: 'Dan, Nov 2026',
    verify: '⚠ VERIFY — the portfolio page lists 16; two are not public.',
  },
  { value: '8', label: 'Exits', source: 'Dan, 24 Nov 2026' },
  { value: '1,000+', label: 'Jobs created', source: 'Dan, 24 Nov 2026' },
  { value: '$50m+', label: 'Raised by our companies', source: 'Dan, 24 Nov 2026' },
  {
    value: '$250m+',
    label: 'Value of the companies we have built or invested in',
    source: 'Dan, 24 Nov 2026',
  },
];

// Buyers of our companies, in the order the sales happened to be listed on the portfolio page.
// Source: the `outcome` of each exited company in src/data/portfolio.ts. Click2Sure's buyer is
// not named there, so it is left out here too. BVNK bought JinPay's licences, not the company, so it is
// not listed (Dan, 2 Dec 2026).
export const acquirers = ['Groupon', 'Naspers', 'Campaign Monitor', 'Massmart (Walmart)', 'SMG'];

// The larger buyers, shown as logos in the home page band (Dan, 2 Dec 2026). Logos are served by
// Logo.dev from each company's own domain; they identify the buyers and imply no endorsement.
// Massmart is shown as part of Walmart, with Walmart's logo (Dan, 2 Dec 2026). Walmart took control of
// Massmart with 51% in 2010 and bought the rest in 2022 (Mail & Guardian, 17 Nov 2022). Logo.dev's
// free plan needs a visible credit link: it sits in the site footer whenever logos are on.
export const buyerLogos: Array<{ name: string; domain: string | null }> = [
  { name: 'Groupon', domain: 'groupon.com' },
  { name: 'Naspers', domain: 'naspers.com' },
  { name: 'Campaign Monitor', domain: 'campaignmonitor.com' },
  // Logo.dev returns no image for walmart.com; massmart.co.za returns the Walmart spark, which
  // Massmart now uses (checked on the live site, 2 Dec 2026).
  { name: 'Massmart (Walmart)', domain: 'massmart.co.za' },
  { name: 'SMG', domain: 'smg.com' },
];

/** Logo.dev image URL for a domain, or null when no key is set (the band then shows names). */
export function logoUrl(domain: string): string | null {
  const key = import.meta.env.PUBLIC_LOGO_DEV_KEY;
  if (!key) return null;
  const params = new URLSearchParams({ token: key, size: '128', format: 'png', retina: 'true', greyscale: 'true' });
  return `https://img.logo.dev/${domain}?${params}`;
}

// Who the site is for. Each path lands on the matching part of the contact page.
export const audiences = [
  {
    id: 'founders',
    who: 'Founders',
    line: 'You know a service industry from the inside and can see the work software should do.',
    cta: 'Build with us',
  },
  {
    id: 'operators',
    who: 'Operators',
    line: 'You have run teams in a services business and want to be the founder of its replacement.',
    cta: 'Join a build',
  },
  {
    id: 'investors',
    who: 'Co-investors',
    line: 'You want access to studio-built companies with an operator team already inside them.',
    cta: 'Talk to us',
  },
];
