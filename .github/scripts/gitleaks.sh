#!/usr/bin/env bash
# Scans the whole git history for secrets committed by mistake. The binary is a pinned version,
# checked against its published checksum before it runs. Test-only values that look like keys go in
# .gitleaksignore, each with its reason. Output is redacted: file, line and rule, never the value.
set -euo pipefail

V="${GITLEAKS_VERSION:-8.30.1}"
asset="gitleaks_${V}_linux_x64.tar.gz"
base="https://github.com/gitleaks/gitleaks/releases/download/v${V}"
dir="$(mktemp -d)"

curl -sSfL "${base}/${asset}" -o "${dir}/${asset}"
curl -sSfL "${base}/gitleaks_${V}_checksums.txt" -o "${dir}/checksums.txt"
(cd "${dir}" && grep "  ${asset}\$" checksums.txt | sha256sum -c -)
tar -xzf "${dir}/${asset}" -C "${dir}" gitleaks

"${dir}/gitleaks" git --redact --no-banner .
