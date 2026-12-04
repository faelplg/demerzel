#!/bin/sh
# Negative tests use disposable copies; never change the pinned checkout.
set -eu
: "${ARCHITECTURE_SYSTEMS_ROOT:?Set ARCHITECTURE_SYSTEMS_ROOT to the clean pinned checkout}"
root=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
mkdir -p "$tmp/product/docs"
cp -R "$root/docs/architecture" "$tmp/product/docs/architecture"
verify=$tmp/product/docs/architecture/tools/verify-theme.ts
expect_failure() {
  if bun "$verify" > "$tmp/result" 2>&1; then
    printf 'FAIL: expected rejection: %s\n' "$1" >&2
    exit 1
  fi
  if ! grep -F "$2" "$tmp/result" > /dev/null; then
    cat "$tmp/result"
    exit 1
  fi
  printf 'PASS: %s\n' "$1"
}
bun "$verify" > "$tmp/result"
printf 'PASS: byte-identical theme at clean pin\n'
printf '\ncorruption\n' >> "$tmp/product/docs/architecture/theme/specification.c4"
expect_failure 'vendored byte drift rejected' 'Vendored file differs'
cp "$root/docs/architecture/theme/specification.c4" "$tmp/product/docs/architecture/theme/specification.c4"
printf 'extra' > "$tmp/product/docs/architecture/theme/extra.css"
expect_failure 'unlisted theme file rejected' 'Theme directory differs'
rm "$tmp/product/docs/architecture/theme/extra.css"
git clone -q --local --no-hardlinks "$ARCHITECTURE_SYSTEMS_ROOT" "$tmp/standard" 2> "$tmp/clone.log"
ARCHITECTURE_SYSTEMS_ROOT=$tmp/standard
export ARCHITECTURE_SYSTEMS_ROOT
printf 'dirty' > "$tmp/standard/untracked-test"
expect_failure 'dirty standard checkout rejected' 'checkout is dirty'
rm "$tmp/standard/untracked-test"
git -C "$tmp/standard" -c user.name='Architecture test' -c user.email='architecture-test@example.invalid' -c commit.gpgsign=false commit --allow-empty -qm 'test: move standard revision'
expect_failure 'wrong standard revision rejected' 'revision mismatch'
