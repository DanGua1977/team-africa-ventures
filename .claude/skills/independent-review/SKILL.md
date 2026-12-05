---
name: independent-review
description: Review a high-risk change with a fresh agent that sees only the diff, a short brief and this checklist, before its pull request. Use for any change to server.mjs (routing, redirects, headers, the contact form) or the Dockerfile.
---

# Independent review

The session that wrote a change cannot grade it.

## When

Any change touching these (the same list as `HIGH_RISK` in `.github/scripts/independent-review-check.sh`):
- `server.mjs`: routing, redirects, security headers, and the contact form, which handles visitors' names and emails
- `Dockerfile`: what runs in production and as which user

## How

1. Finish the change and its tests, and commit them.
2. Write a short brief (not committed): what it is for, its acceptance criteria, the files it changes.
3. Start a fresh agent (the Agent tool, general-purpose) with only `git diff <base>...HEAD`, the brief and the checklist. Never the conversation.
4. Findings as a table: file and line, severity (blocking, should fix, note), what is wrong, the case that goes wrong.
5. Fix every blocking finding and every real should-fix; review again if code changed.
6. In the PR text, `## Independent review`, a line on what the reviewer saw, and `Verdict: PASS` or `Verdict: FINDINGS ADDRESSED` with each finding and what was done. Never write a verdict for a review that did not run.

## Checklist

- Correctness against the brief, and nothing beyond it.
- Redirects: no `Location` can point at another site (`//host`, backslashes, encoded slashes, absolute-form request lines, odd Host headers).
- Files: nothing outside `dist` can be read.
- Contact form: the same-origin check, rate limit, honeypot and size limit still hold; retries can't send a message twice; nothing a visitor writes reaches the logs.
- Headers: every response still carries the security headers.
- Health: `/healthz` answers 200 `ok` on any host, and no request can stop the process.
- Secrets: none in code, tests, fixtures or logs.
- The project's own rules, from CLAUDE.md.
- The tests would fail if the code were wrong, and none was weakened.
