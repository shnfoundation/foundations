#!/usr/bin/env bash
# Moves Astro and its official packages to their newest versions, runs every check and writes a report.
# Used by .github/workflows/astro-latest.yml:  scripts/update-astro.sh <report file>
set -euo pipefail
report=$1
out=${GITHUB_OUTPUT:-/dev/null}

# The updater asks one question before a new major version. Enter means yes.
printf '\r' | npx --yes @astrojs/upgrade@latest
if git diff --quiet -- package.json package-lock.json; then
  echo "Astro is already at its newest version."
  echo "changed=no" >> "$out"
  exit 0
fi

{
  echo "Astro and its official packages, at their newest versions."
  echo
  echo '```diff'
  git diff --unified=0 -- package.json | grep '^[-+] ' || true
  echo '```'
  echo
  echo "| Check | Result |"
  echo "| --- | --- |"
} > "$report"

passed=yes
check() {
  local name=$1
  shift
  if "$@"; then echo "| $name | passed |" >> "$report"
  else
    echo "| $name | **failed** |" >> "$report"
    passed=no
  fi
}
# A clean install without --legacy-peer-deps, because the updater may have used it.
check "Clean install" npm ci
check "Types, lint, tests and build" npm run check
check "Sites with other settings" npm run test:builds
check "Pages in a real browser" npm run test:ui

git add package.json package-lock.json
git commit --quiet -m "build: update Astro to $(node -p "require('./package.json').dependencies.astro.replace(/[^0-9.]/g, '')")"
echo "changed=yes" >> "$out"
echo "passed=$passed" >> "$out"
