#!/usr/bin/env bun
// PR-local guard. No GitHub API, credentials or model parsing is needed.
const [base, head] = Bun.argv.slice(2);
if (!base || !head || Bun.argv.length !== 4) {
  console.error('Usage: bun .github/scripts/architecture-drift.ts <base> <head>');
  process.exit(2);
}
function git(args: string[], stdin?: string): string {
  const result = Bun.spawnSync(['git', ...args], {
    stdin: stdin === undefined ? 'ignore' : new TextEncoder().encode(stdin),
    stdout: 'pipe', stderr: 'pipe',
  });
  if (result.exitCode !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.toString()}`);
  return result.stdout.toString();
}
// Resolve first, so arguments cannot turn into revision options.
const resolve = (ref: string) => git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim();
const baseCommit = resolve(base);
const headCommit = resolve(head);
const range = `${baseCommit}..${headCommit}`;
const paths = git(['diff', '--name-only', '--no-renames', '-z', `${baseCommit}...${headCommit}`, '--']).split('\0');
const mapped = paths.some(path => path === 'src/cli.ts' || ['src/cli/', 'src/core/', 'src/herdr/', 'src/radiant/'].some(prefix => path.startsWith(prefix)));
if (!mapped || paths.some(path => path.startsWith('docs/architecture/'))) {
  console.log('PASS: no mapped-source drift (unmapped change or architecture updated).');
  process.exit(0);
}
// interpret-trailers excludes body prose and accepts only actual commit trailers.
const skipped = git(['log', '-z', '--format=%B', range, '--']).split('\0').some(message =>
  git(['interpret-trailers', '--parse'], message).split('\n').some(line =>
    /^Architecture-Drift: skip[ \t]+-[ \t]+\S.*$/i.test(line)));
if (skipped) {
  console.log('PASS: Architecture-Drift skip trailer with a reason in the PR range.');
  process.exit(0);
}
console.error('FAIL: mapped source changed without docs/architecture/. Update the model or use Architecture-Drift: skip - <reason> as a commit trailer.');
process.exit(1);
