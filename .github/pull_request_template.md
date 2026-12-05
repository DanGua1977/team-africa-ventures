## Change
<fix: what / feat: what / chore: what>

## What changed (three lines)

## Tests added (names)

## Evidence
<build and Playwright output summary; tests committed first and shown failing>

## Risk
<low / high. High = server.mjs (routing, headers, contact form) or the Dockerfile.>

## Independent review
<n/a, or: what the reviewer saw, each finding and its fix, then a line "Verdict: PASS" or "Verdict: FINDINGS ADDRESSED">

## Still stubbed / ⚠ VERIFY

## New env vars
<none / names only>

## Dan's review (10 minutes)
- [ ] `ci` is green
- [ ] The test names match the plan
- [ ] No existing test changed, or I read why and added `tests-changed-approved`
- [ ] No secret, credential or real personal data in the diff
- [ ] High risk: independent review attached and its findings addressed
- [ ] Every new figure or claim has a `source` in `src/data`
