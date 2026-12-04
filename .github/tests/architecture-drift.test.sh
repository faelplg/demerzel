#!/bin/sh
set -eu
script=$(cd "$(dirname "$0")/../scripts" && pwd)/architecture-drift.ts
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
mkdir "$tmp/repo"
cd "$tmp/repo"
git init -q
git config user.name 'Architecture test'
git config user.email 'architecture-test@example.invalid'
git config commit.gpgsign false
mkdir -p src/cli src/core src/herdr src/radiant docs/architecture
printf 'base\n' > README.md
git add .
git commit -qm 'test: initialize fixture'
base=$(git rev-parse HEAD)
check() {
  expected=$1
  name=$2
  actual=0
  bun "$script" "$base" HEAD > "$tmp/result" 2>&1 || actual=$?
  if [ "$actual" -ne "$expected" ]; then
    cat "$tmp/result"
    printf 'FAIL: %s (expected %s, got %s)\n' "$name" "$expected" "$actual"
    exit 1
  fi
  printf 'PASS: %s\n' "$name"
}
change() {
  git checkout -q --detach "$base"
  mkdir -p "$(dirname "$1")"
  printf 'change\n' > "$1"
  git add .
  git commit -qm 'test: change fixture'
}
for path in src/cli.ts src/cli/run.ts src/core/task.ts src/herdr/backend.ts src/radiant/dispatch.ts; do
  change "$path"
  check 1 "mapped change fails: $path"
done
printf 'model\n' > docs/architecture/model.c4
git add .
git commit -qm 'docs: update model'
check 0 'mapped plus architecture passes across multiple commits'
change README.md
check 0 'unmapped change passes'
change docs/architecture/model.c4
check 0 'architecture-only change passes'
change src/core/task.ts
git commit --allow-empty -qm 'docs: explain exception' -m 'Architecture-Drift: skip - comments only; behavior is unchanged'
check 0 'skip trailer with reason passes on another commit'
change src/core/task.ts
git commit --allow-empty -qm 'docs: empty exception' -m 'Architecture-Drift: skip'
check 1 'skip trailer without reason fails'
git commit --allow-empty -qm 'docs: empty separator' -m 'Architecture-Drift: skip - '
check 1 'skip trailer with whitespace-only reason fails'
change src/core/task.ts
git commit --allow-empty -qm 'docs: mention exception' -m 'Architecture-Drift: skip - this is body prose

This sentence makes the preceding line body text.'
check 1 'body prose cannot bypass the guard'
change src/core/task.ts
git mv src/core/task.ts README-renamed.md
git commit -qam 'test: move mapped file out of source'
check 0 'net change only adds an unmapped file'
# A mapped file deleted or renamed from the base is still a mapped change.
git checkout -q --detach "$base"
printf 'base mapped\n' > src/core/existing.ts
git add .
git commit -qm 'test: establish mapped base'
base=$(git rev-parse HEAD)
git mv src/core/existing.ts moved.ts
git commit -qm 'test: rename mapped source'
check 1 'rename out of mapped source fails'
check_bad=0
bun "$script" missing-ref HEAD > "$tmp/result" 2>&1 || check_bad=$?
[ "$check_bad" -ne 0 ] || exit 1
printf 'PASS: missing history fails closed\n'
