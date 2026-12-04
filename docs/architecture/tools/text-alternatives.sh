#!/bin/sh
# Check by default; --write regenerates the committed derived alternative.
set -eu
cd "$(dirname "$0")/../../.."
case "${1:---check}" in --check|--write) mode=${1:---check} ;; *) echo 'Usage: text-alternatives.sh [--check|--write]' >&2; exit 2 ;; esac
bun docs/architecture/tools/verify-theme.ts
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
npx --yes likec4@1.61.1 export json docs/architecture --pretty --skip-layout -o "$tmp/model.json"
# Validate semantic invariants as well as derived prose freshness.
bun docs/architecture/tools/check-model.ts "$tmp/model.json"
python3 "$ARCHITECTURE_SYSTEMS_ROOT/tools/text-alternative-from-json.py" "$tmp/model.json" "$tmp/text-alternatives.md" docs/architecture/theme/theme-map.json > /dev/null
if [ "$mode" = --write ]; then
  cp "$tmp/text-alternatives.md" docs/architecture/generated/text-alternatives.md
else
  diff -u docs/architecture/generated/text-alternatives.md "$tmp/text-alternatives.md"
fi
printf 'PASS: generated text alternatives %s\n' "$mode"
