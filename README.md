# Team Africa Ventures website

The public site for Team Africa Ventures. It is a static site built with Astro. A small Node server with no dependencies serves it, so it runs on Railway, Render, Fly.io or any Docker host.

Pages: Home, How we build (`/approach/`), Portfolio, Team, Contact and a 404 page.

Positioning (v2, 24 Nov 2026): an operator-led venture builder that builds AI-first companies with founders. The companies run with minimal headcount and are built to replace manual, people-heavy service incumbents globally.

## Run it locally

```bash
npm ci
npm run dev        # http://localhost:4321, with hot reload
npm run preview    # production build, served by server.mjs on $PORT (default 8080)
```

Node 20.3 or newer is required. Node 22 is recommended.

## Edit the content

You can change all the words and figures without touching layout code.

| What | File |
|---|---|
| Email, city, track record, the three audience paths | `src/data/site.ts` |
| Portfolio companies | `src/data/portfolio.ts` |
| Partners, build team and bios | `src/data/team.ts` |
| Thesis, at-a-glance profile, builder vs fund, focus areas, process, criteria | `src/data/approach.ts` |
| Team photos | `public/images/team/` (square JPG, at least 800px) |

Each entry records its source. Anything unconfirmed is marked `⚠ VERIFY` and listed in `docs/OPEN_QUESTIONS.md`.

## Test it

```bash
npm run build      # type check and build; fails on any error
npm run test:e2e   # Playwright at 1280px and 390px against the built site
npm run test:all   # both, exactly what CI runs
```

The first time on a new machine, run `npx playwright install chromium`.

## Deploy to Railway

The repo has a `Dockerfile`, so Railway builds it with Docker automatically. Nothing else needs configuring.

1. Push this repo to GitHub.
2. In Railway, choose **New project**, then **Deploy from GitHub repo**, and pick the repo.
3. Optional: under **Settings**, then **Deploy**, set the health check path to `/healthz`.
4. Under **Settings**, then **Networking**, generate a Railway domain to check the deploy.
5. Add the custom domain `www.teamafricaventures.com`. Railway shows a CNAME record. Add it at your DNS provider, then redirect the bare domain to `www`.
6. If the site will live on a different URL, set the variable `SITE_URL`, for example `https://tav.up.railway.app`. It sets canonical links, the sitemap and social cards. The default is `https://www.teamafricaventures.com`.

Railway sets `PORT` itself. No secrets are needed.

Railway's older `railway.json` / `railway.toml` config files are deprecated and stop being read on 1 December 2026, so this repo leaves them out.

### Other hosts

- **Render, Fly.io or Cloud Run:** deploy the `Dockerfile` as it is. Health check: `GET /healthz`.
- **Any static host** (Netlify, Cloudflare Pages, Vercel): build command `npm run build`, output folder `dist`. You won't need `server.mjs`.

## Design system (v4, flat)

- **Direction:** bold and plain, with no gradients:
  - one sans family (Urbanist) for headings and reading text;
  - sentence-case navigation and buttons, square corners, a short heavy bar over section titles;
  - colour used in whole bands: navy for the record, ember for the closing ask, a dark footer.
- **Brand anchors:** navy `#282557` and ember `#EA5B31`. Ember is for the seed in the mark, the one primary button and the closing band.
- **Light and dark themes:** semantic tokens use `light-dark()`. `.band-navy` keeps light text and `.band-ember` keeps dark text in both themes; `.on-dark` stays dark in both. The theme button remembers the reader's choice.
- **Home page:**
  - the headline beside the mark, whose seed grows once on load, the only animation on the page;
  - the record on navy, with the buyers of our companies;
  - the companies, as plain rows;
  - Build, Back and Scale as three ordered steps;
  - "Start here" paths for founders, operators and co-investors, on ember.
- **Motion**, only for readers who allow it (`prefers-reduced-motion: no-preference`):
  - on load, page titles rise out of a mask and, on the home page, the mark draws its two lines before the seed grows;
  - blocks below the first section rise into place as they scroll into view, lists item by item;
  - the record figures count up once, and the buyers' names move past in a band with a pause button;
  - outline buttons and the "Start here" cards fill from the bottom on hover.
  - Nothing is hidden without JavaScript: reveals only switch on when a script in the page head adds `js-motion`.
- **How we build** holds the details: the at-a-glance profile, the builder-versus-fund comparison, commitments, the process and the criteria.
- **Machine-readable:** `/llms.txt` gives AI assistants a plain-text summary, and every page carries Organization and portfolio schema.
- **Logo:** the flat vector mark is in `src/components/Mark.astro`: lines in the text colour, a solid ember seed. The process stages on How we build show it one part at a time.
- **Social card and icons:** run `node scripts/render-brand-assets.mjs` to regenerate them.
