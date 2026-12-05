#!/usr/bin/env bash
# A PR that changes high-risk files must carry, in its text, a "## Independent review" section and a
# line "Verdict: PASS" or "Verdict: FINDINGS ADDRESSED".
# Keep HIGH_RISK the same as the list in .claude/skills/independent-review/SKILL.md.
set -euo pipefail

# server.mjs: routing, redirects, headers and the contact form (visitors' names and emails).
# Dockerfile: what runs in production and as which user.
HIGH_RISK='^(server\.mjs|Dockerfile)$'

risky="$(git diff --name-only "${BASE_REF}...HEAD" | grep -E "${HIGH_RISK}" || true)"
if [ -z "${risky}" ]; then echo "No high-risk files changed."; exit 0; fi
echo "High-risk files changed:"; printf '%s\n' "${risky}" | sed 's/^/  /'

body="$(printf '%s\n' "${PR_BODY:-}" | tr -d '\r')"
if printf '%s\n' "${body}" | grep -qE '^#{2,3} *Independent review' \
  && printf '%s\n' "${body}" | grep -qE '^Verdict: *(PASS|FINDINGS ADDRESSED)'; then
  echo "Independent review found in the PR text."; exit 0
fi
echo "::error::High-risk files changed, but the PR text has no independent review. See .claude/skills/independent-review/SKILL.md."
exit 1
