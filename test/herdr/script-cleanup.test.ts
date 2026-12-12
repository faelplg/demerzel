import { expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { git } from "../../src/core/git.ts";
import { sandbox } from "../core/helpers/sandbox.ts";

// Exercise the actual script finally blocks with fake executables. No herdr
// server or model harness is started, even when the fake claims it survived.
for (const [script, survives, stateWorktree] of [
  ["smoke", false, false],
  ["smoke", true, false],
  ["smoke", false, true],
  ["scenario", false, false],
  ["scenario", true, false],
] as const) {
  test(`${script} ${stateWorktree ? "preserves state and registry for a live worktree" : survives ? "prints and fails on a survivor" : "cleans temporary directories and keeps its report"}; fails if finally skips verification or always removes state`, async () => {
    const sb = sandbox();
    const state = join(sb.root, "server.json");
    const out = join(sb.root, "output", "smoke-report.json");
    const bin = join(sb.root, "bin");
    mkdirSync(bin);
    const herdr = join(bin, "herdr");
    const executable = (name: string, source: string) => {
      const path = join(bin, name);
      writeFileSync(path, `#!${process.execPath}\n${source}\n`);
      chmodSync(path, 0o755);
    };
    executable("herdr", `
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const path = ${JSON.stringify(state)};
const args = process.argv.slice(2);
const s = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
if (args[0] === '--version') console.log('herdr 0.9.5');
else if (args[2] === 'server' && args[3] !== 'stop') {
  let worktree;
  if (${script === "smoke" && !survives}) {
    const root = ${JSON.stringify(sb.root)};
    const stateHome = join(root, readdirSync(root).find(name => name.startsWith('dz-smoke-state-')));
    worktree = ${stateWorktree} ? join(stateHome, 'demerzel/projects/fixture/worktrees/closed') : stateHome + '-neighbor';
    const result = Bun.spawnSync(['git', '-C', ${JSON.stringify(sb.repo)}, 'worktree', 'add', '--detach', worktree], { stdout: 'pipe', stderr: 'pipe' });
    if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  }
  writeFileSync(path, JSON.stringify({ session: args[1], config: process.env.XDG_CONFIG_HOME, alive: true, stops: 0, worktree }));
} else if (args[2] === 'server') {
  s.stops = (s.stops ?? 0) + 1; s.alive = ${survives};
  writeFileSync(path, JSON.stringify(s)); console.log('stop requested'); process.exitCode = ${survives ? 1 : 0};
} else if (args[2] === 'status') console.log(JSON.stringify({ server: { running: !!s.alive, compatible: true, version: '0.9.5', session: args[1] } }));
else { console.error('fixture refuses workspace setup'); process.exitCode = 1; }
`);
    executable("ps", `
import { readFileSync } from 'node:fs';
const s = JSON.parse(readFileSync(${JSON.stringify(state)}, 'utf8'));
if (s.alive) console.log('42 ' + ${JSON.stringify(herdr)} + ' --session ' + s.session + ' server');
`);
    executable("codex", "console.log('codex fixture version');");
    try {
      const p = Bun.spawn([process.execPath, join(import.meta.dir, `${script}.ts`)], {
        env: {
          ...sb.env, PATH: `${bin}:${sb.env["PATH"]}`, TMPDIR: sb.root,
          DEMERZEL_RADIANT_ROOT: process.env["DEMERZEL_RADIANT_ROOT"],
          DEMERZEL_SMOKE_REPO: sb.repo, DEMERZEL_SMOKE_HARNESSES: "codex",
          DEMERZEL_SMOKE_OUT: survives ? out : undefined,
        }, stdout: "pipe", stderr: "pipe",
      });
      const [stdout, stderr, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
      const fake = JSON.parse(readFileSync(state, "utf8"));
      const reportRoot = join(sb.repo, ".radiant", "smoke");
      const reportPath = script === "smoke" && !survives ? join(reportRoot, readdirSync(reportRoot)[0]!, "smoke-report.json") : out;
      const report = script === "smoke" ? JSON.parse(readFileSync(reportPath, "utf8"))
        : JSON.parse(stdout.split("\n").find((line) => line.startsWith('{"session"')) ?? "{}");
      expect(stderr).toBe("");
      expect(report.serverStop.stopped).toBe(!survives);
      expect(report.serverStop.survivingSession).toBe(survives ? fake.session : null);
      expect(stdout).toContain(JSON.stringify(report.serverStop));
      expect(fake.stops).toBe(survives ? 2 : 1);
      expect(existsSync(fake.config)).toBe(survives);
      expect(existsSync(script === "smoke" ? report.paths.state : report.state)).toBe(stateWorktree);
      if (script === "smoke") {
        expect(report.leftovers.registry).toBe(stateWorktree ? report.paths.state : null);
        if (fake.worktree) {
          expect(existsSync(join(fake.worktree, ".git"))).toBe(true);
          const worktrees = git(sb.repo, ["worktree", "list", "--porcelain"], sb.env);
          expect(worktrees.code).toBe(0);
          expect(worktrees.stdout).toContain(`worktree ${fake.worktree}`);
          expect(worktrees.stdout).not.toContain("prunable");
          expect(report.leftovers.worktrees).toContain(fake.worktree);
        }
        if (stateWorktree) expect(stdout).toContain(`Preserving temporary state at ${report.paths.state}`);
      }
      if (survives) expect(code).toBe(1);
      if (script === "smoke") expect(existsSync(join(dirname(reportPath), "smoke.log"))).toBe(true);
    } finally {
      if (existsSync(state)) {
        const fake = JSON.parse(readFileSync(state, "utf8"));
        if (fake.config) rmSync(fake.config, { recursive: true, force: true });
      }
      sb.cleanup();
    }
  });
}
