#!/usr/bin/env bash
# Fails the PR, unless Dan added the label `tests-changed-approved`, when:
#  - a code commit (not `test(` / `test:`) modifies or deletes an existing test file, or
#  - a test commit comes after a code commit (tests must lead).
set -euo pipefail
TEST_PATHS=(':(glob)tests/**')
BASE=$(git merge-base "$BASE_REF" HEAD)
problems=""
seen_code=0
for c in $(git rev-list --reverse --no-merges "$BASE"..HEAD); do
  subject=$(git log -1 --format=%s "$c")
  if [[ "$subject" == test\(* || "$subject" == test:* ]]; then
    [ "$seen_code" = 1 ] && problems+="test commit after code: ${c:0:7} $subject"$'\n'
    continue
  fi
  seen_code=1
  touched=$(git diff-tree --no-commit-id --name-only -r --diff-filter=MD "$c" -- "${TEST_PATHS[@]}")
  [ -n "$touched" ] && problems+="${c:0:7} changed existing tests: $(echo $touched)"$'\n'
done
if [ -z "$problems" ]; then echo "Tests lead and no existing test was changed."; exit 0; fi
printf '%s' "$problems"
if echo "${LABELS:-[]}" | grep -q '"tests-changed-approved"'; then echo "Approved by label."; exit 0; fi
echo "::error::Existing tests changed or tests added after code. Dan reviews, then adds the label tests-changed-approved."
exit 1
