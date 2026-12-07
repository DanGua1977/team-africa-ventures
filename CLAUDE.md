# Team Africa Ventures website

## What this is
The public marketing site for Team Africa Ventures, an early-stage fund and company builder in Cape Town.
It is a static Astro site, served by `server.mjs` (Node, no dependencies) and deployed with the `Dockerfile` to Railway.
Open questions: `docs/OPEN_QUESTIONS.md`.

## Run it
- Install: `npm ci`
- Dev server: `npm run dev` → http://localhost:4321
- Production build and serve: `npm run preview` → http://localhost:8080
- Once per clone: `git config core.hooksPath .githooks` (scans staged files for secrets before each commit)

## Test it (the gate)
- Build and type check: `npm run build`. It must report 0 errors.
- End to end: `npm run test:e2e` (Playwright, 1280 and 390 px, against `dist/`)
- Everything CI runs: `npm run test:all`
- Tests never call external services.
- CI also runs `npm audit`, Semgrep, gitleaks over the whole history, the test-tamper check and the
  independent-review check. `weekly.yml` adds a passive ZAP baseline of the live site every Monday.
  Alerts accepted as by design are listed with reasons in `.zap/rules.tsv`; fix an alert before listing it.

## How we work
- One change, one branch, one PR. Never merge or deploy; Dan does.
- Tests first for new behaviour, committed as `test(...)` before any code commit. Never change an existing
  test to make it pass; if one must change, Dan adds the label `tests-changed-approved`.
- Changes to `server.mjs` or the `Dockerfile` get an independent review before the PR:
  `.claude/skills/independent-review/SKILL.md`. CI fails the PR without its verdict.
- PRs use `.github/pull_request_template.md`. GitHub Actions are pinned to commit SHAs.
- Stage files by path. Never commit `.env*`.
- Content lives in `src/data/*.ts`. Every figure keeps a `source`. Anything unconfirmed gets `⚠ VERIFY`
  and a line in `docs/OPEN_QUESTIONS.md`.
- Insights pieces are markdown in `src/content/insights/`, public only without `draft: true`:
  `docs/INSIGHTS.md`. The tests also build `tests/fixtures/insights` into `dist-fixtures` on port 4325.
- Production runs only from tagged `main` on Railway. Don't touch it outside a deploy Dan has approved.

## Rules that are law here
- No figure, date or company claim goes on the site without a source in the data file.
- The `/healthz` route returns 200 `ok`, because the deploy health check depends on it.
- Every response carries the security headers (use `head()` in `server.mjs`). Redirects are built from the
  cleaned path, never from the raw request path, so a `Location` can't point at another site.
- The security policy allows no inline code wholesale. `server.mjs` allows each page's own `<script>` and
  `<style>` blocks by hash, worked out from the built page. A `style=""` attribute or an `on*=""` handler is
  refused by the browser without an error on the page, so use a class or `addEventListener` (this covers
  HTML inside insights markdown too). `tests/scan-baseline.spec.ts` fails if a page has anything refused as it loads.
- Images are served `Cross-Origin-Resource-Policy: cross-origin` (email signature logo, share card, icons),
  and so is the redirect to www for an image; everything else is `same-origin`. Images carry no inline
  styles: an SVG gets the strict policy, which would refuse them.
- The bare domain and the Railway service address redirect to www; `/healthz` answers on any host.
- The pages have no horizontal scroll at 390 px (tested).
- The contact form posts to `/api/contact` in `server.mjs`, which emails `info@` through Resend (`RESEND_API_KEY`).
  Never log what visitors write. Tests use `tests/stubs/email-api.mjs`, never the real API.

## Gotchas
- The mark is flat: lines take the text colour and the seed is always ember. No gradients.
- Set the mark's `strokeWidth` in viewBox units (the mark is 558 wide), heavier as it gets smaller.
  Don't use `vector-effect: non-scaling-stroke`.
- Email signature logos: `public/email/tav-logo-v2.png` (flat mark, Dec 2026) is the current one, loaded
  from https://www.teamafricaventures.com. `public/email/tav-logo.png` (old mark) stays for signatures
  installed before Dec 2026; leave it alone. Both are rendered by `scripts/render-brand-assets.mjs`.
- The Logo.dev key only works from its allowed domains, set in Logo.dev → API Keys → Manage. Keep
  `*.teamafricaventures.com` there: the site runs on www, and a missing entry makes Logo.dev refuse
  every logo, so the band hides them all (4 Dec 2026). Tests use a stand-in, so they won't catch it.
- Railway's `railway.json` and `railway.toml` are deprecated as of 1 Dec 2026. Use the Dockerfile.
