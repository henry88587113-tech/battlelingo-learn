#!/usr/bin/env bash
# Build, verify, and publish the site to the gh-pages branch that GitHub Pages serves.
# Usage: bash scripts/publish.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

echo "→ build"
node scripts/build.mjs

echo "→ verify"
node scripts/check.mjs

tmp="$(mktemp -d "${TMPDIR:-/tmp}/bl-learn-publish.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

cp -a dist/. "$tmp/"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="BattleLingo Learn" -c user.email="noreply@battlelingo.com" commit -q -m "Publish site $(date -u +%Y-%m-%dT%H:%MZ)"
# PUBLISH_REMOTE lets CI push with its own token URL; a local run keeps origin.
remote="${PUBLISH_REMOTE:-$(git -C "$root" remote get-url origin)}"
git remote add origin "$remote"
git push -f origin gh-pages

echo "→ pushed gh-pages. GitHub Pages rebuilds in about a minute."
echo "  https://henry88587113-tech.github.io/battlelingo-learn/"
