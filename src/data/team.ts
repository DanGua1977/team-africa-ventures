// Team. Sources: "Meet the team" slides in Team_Africa_Ventures_Overview.pptx, the live site bios,
// and Dan's own profile. Photos are cropped from the deck (300px).
// ⚠ VERIFY — replace with higher-resolution originals (at least 800px square). None were found in
// Drive or Gmail on 24 Nov 2026.

export type Person = {
  name: string;
  role: string;
  photo?: string; // falls back to a monogram when missing
  bio: string[];
  linkedin?: string; // ⚠ VERIFY — add profile URLs
};

// Daniel and Wayne founded Team Africa Ventures together. Shown under "Founders", each titled
// Partner (Dan, 1 Dec 2026).
export const founders: Person[] = [
  {
    name: 'Daniel Guasco',
    role: 'Partner',
    photo: '/images/team/daniel.jpg',
    bio: [
      'Daniel started his first business at 12. He co-founded Twangoo, sold it to Groupon 156 days after founding, and went on to co-run Groupon in South Africa and across Central and Eastern Europe.',
      'He founded and exited Click2Sure, remains an investor and advisor at Hyperli, and runs an AI consultancy that builds AI operating layers for small and mid-sized businesses. He is a former chairman of Silicon Cape.',
      'He holds an MBA from London Business School and completed the Singularity University executive programme.',
    ],
  },
  {
    name: 'Wayne Gosling',
    role: 'Partner',
    photo: '/images/team/wayne.jpg',
    bio: [
      'Wayne sold his first business while still at university. He co-founded Twangoo, sold it to Groupon and became Groupon’s South African CEO.',
      'He is a strong advocate of lean start-ups and an exit-centric focus: a quick build from concept to execution, based on experience, talent and insight. His strengths are systems, processes and execution.',
    ],
  },
];

// ⚠ VERIFY — Aretha's surname, title and bio. Role inferred from her work on payments,
// payroll and portfolio admin (aretha@teamafricaventures.com).
export const team: Person[] = [
  {
    name: 'Aretha',
    role: 'Finance and operations',
    bio: ['Aretha runs finance and operations across Team Africa Ventures and its companies.'],
  },
  // Igor and Tala: added at Dan's request, 1 Dec 2026. LinkedIn URLs from Dan. Surnames from those
  // URLs and Igor's work email. Summaries from Dan's meeting notes with each of them (Jul-Oct 2026);
  // their LinkedIn pages could not be read automatically.
  // ⚠ VERIFY — titles and summaries with Igor and Tala before the domain goes live; add photos.
  {
    name: 'Igor Miazek',
    role: 'Engineering and architecture',
    bio: [
      'Igor works on architecture, security and data engineering for studio builds, and joins client calls when the work gets technical.',
    ],
    linkedin: 'https://www.linkedin.com/in/igormiazek/',
  },
  {
    name: 'Tala Flaifel',
    role: 'AI engineering',
    bio: [
      'Tala builds the studio\'s AI tools, from lead generation to proposal builders and partner systems, taking each from first prototype to production.',
    ],
    linkedin: 'https://www.linkedin.com/in/tala-flaifel/',
  },
  // William: added at Dan's request, 2 Dec 2026, with the title Dan gave and the LinkedIn URL he sent.
  // Summary drawn from William's own LinkedIn profile (based in Taiwan; "focused on acquiring and
  // building durable businesses"). His other firm is left unnamed, as in the partners' bios.
  // ⚠ VERIFY — summary with William; add a photo.
  {
    name: 'William Chin',
    role: 'Asia Chief of Staff',
    bio: [
      'William runs Team Africa Ventures\' work in Asia from Taiwan, and brings a background in acquiring and building durable businesses.',
    ],
    linkedin: 'https://www.linkedin.com/in/willc111/',
  },
];

// Wider team from the circa-2019 deck. Hidden until Dan confirms who is current.
export const SHOW_WIDER_TEAM = false;
export const widerTeam = [
  { name: 'Kobus Fourie', role: 'Head of Finance' },
  { name: 'Kornel Steyn', role: 'Head of Technology' },
  { name: 'Jayde Clayton', role: 'Head of Marketing' },
  { name: 'Celeste Vorster', role: 'Head of Talent' },
  { name: 'William Chin', role: 'Entrepreneur in Residence' },
  { name: 'Michiel van Dijk', role: 'Head of Growth and Business Intelligence' },
  { name: 'Jaime Lilford', role: 'Head of Legal' },
];
