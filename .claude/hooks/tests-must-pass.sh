#!/bin/bash
# Stop hook: no ending a turn with uncommitted changes and a failing build.
# The fast gate here is `npm run build` (astro check + build). The Playwright suite runs in CI.
INPUT=$(cat)
# Second attempt in a row: let Claude stop so it can report a red state honestly.
if echo "$INPUT" | grep -q '"stop_hook_active": *true'; then exit 0; fi
cd "$CLAUDE_PROJECT_DIR" || exit 0
# Clean tree (plan mode, a question, right after a red test commit): allow.
if [ -z "$(git status --porcelain)" ]; then exit 0; fi
OUTPUT=$(npm run build 2>&1)
if [ $? -ne 0 ]; then
  echo "The build or type check is failing. Fix the code, not the tests, or explain why you are stopping red." >&2
  echo "$OUTPUT" | tail -40 >&2
  exit 2
fi
exit 0
