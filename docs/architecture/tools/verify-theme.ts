#!/usr/bin/env bun
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, basename } from 'node:path';
const root = process.env.ARCHITECTURE_SYSTEMS_ROOT;
if (!root) throw new Error('Set ARCHITECTURE_SYSTEMS_ROOT to a clean architecture-systems checkout at the pin.');
const directory = resolve(import.meta.dir, '..');
const pin = JSON.parse(readFileSync(resolve(directory, '.architecture-systems.json'), 'utf8')) as { architecture_systems_revision: string; consumed_files: string[] };
function run(argv: string[]): string {
  const result = Bun.spawnSync(argv, { stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) throw new Error(`${argv[0]} failed: ${result.stderr.toString()}`);
  return result.stdout.toString();
}
const revision = run(['git', '-C', root, 'rev-parse', 'HEAD']).trim();
if (revision !== pin.architecture_systems_revision) throw new Error(`architecture-systems revision mismatch: ${revision}`);
if (run(['git', '-C', root, 'status', '--porcelain', '--untracked-files=all']).trim()) throw new Error('architecture-systems checkout is dirty.');
const expected = pin.consumed_files.map(file => {
  if (!/^themes\/demerzel\/[^/]+$/.test(file)) throw new Error(`Invalid theme path: ${file}`);
  const local = resolve(directory, 'theme', basename(file));
  if (!readFileSync(local).equals(readFileSync(resolve(root, file)))) throw new Error(`Vendored file differs: ${local}`);
  return basename(file);
}).sort();
if (JSON.stringify(readdirSync(resolve(directory, 'theme')).sort()) !== JSON.stringify(expected)) throw new Error('Theme directory differs from the consumed-file manifest.');
console.log('PASS: clean pinned checkout and byte-identical vendored theme.');
console.log(run(['python3', resolve(root, 'tools/likec4-theme-contrast.py'), resolve(directory, 'theme/theme-map.json')]));
