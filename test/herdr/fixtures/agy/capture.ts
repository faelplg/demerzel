// Manual owner-tool capture, deliberately outside the test runner.
import { createHash } from "node:crypto";
import { lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, resolve } from "node:path";

const ownerDir = process.argv[2];
if (!ownerDir) throw new Error("usage: bun capture.ts <TECBOT_AGY_DIR>");
const sourceDir = realpathSync(ownerDir);
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
function listing(dir: string, base = dir): unknown[] {
  return readdirSync(dir).sort().flatMap((name): unknown[] => {
    const path = join(dir, name), stat = lstatSync(path);
    return stat.isDirectory() ? listing(path, base) : [[path.slice(base.length), stat.size, stat.mtimeMs]];
  });
}
const before = JSON.stringify(listing(sourceDir));
const rawTemp = mkdtempSync(join(tmpdir(), "dmz-agy-capture-"));
const temp = realpathSync(rawTemp), repo = join(temp, "repo");
const env = { ...process.env, TECBOT_AGY_DIR: sourceDir, TEMPLATE: join(sourceDir, "session-settings.template.json"), PYTHONDONTWRITEBYTECODE: "1" };
function run(argv: string[], cwd = temp) {
  const result = Bun.spawnSync(argv, { cwd, env, stdout: "pipe", stderr: "pipe" });
  return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}
function git(args: string[], cwd = repo) {
  const result = run(["git", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args], cwd);
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}
const template = JSON.parse(readFileSync(join(sourceDir, "session-settings.template.json"), "utf8"));
const trusted: string[] = template.trustedWorkspaces.filter((p: string) => p !== "__WORKTREE__");
const replacements: [string, string][] = [];
function replacePath(path: string, token: string) {
  replacements.push([path, token], [path.replace(temp, rawTemp), token]);
}
replacePath(repo, "<REPO>");
const worktree = join(temp, "worktree"), tracked = join(temp, "tracked"), differing = join(temp, "differing");
for (const path of [worktree, tracked, differing]) replacePath(path, "<WORKTREE>");
replacements.push([temp, "<REPO>/.."], [rawTemp, "<REPO>/.."]);
trusted.forEach((p, i) => replacements.push([p, `<TRUSTED_${i}>`]));
replacements.push([homedir(), "<HOME>"]);
replacements.sort((a, b) => b[0].length - a[0].length);
function normalize(value: unknown): string {
  let text = JSON.stringify(value, null, 2) + "\n";
  for (const [path, placeholder] of replacements) text = text.split(path).join(placeholder);
  if (text.includes(rawTemp.split("/").at(-1)!) || text.includes("/private/") || text.includes(homedir())) {
    throw new Error("capture output still contains a private or scratch path");
  }
  return text;
}
try {
  git(["init", repo], temp);
  git(["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "--allow-empty", "-m", "fixture"]);
  for (const path of [worktree, tracked, differing]) git(["worktree", "add", "--detach", path, "HEAD"]);
  const generated = join(temp, "generated.json"), filtered = join(temp, "filtered.json");
  const generate = run([join(sourceDir, "generate-session-settings.sh"), worktree, generated]);
  const filter = run([join(sourceDir, "filter-agy-settings.sh"), generated, filtered]);
  const install = (path: string) => run([join(sourceDir, "hooks/install-guard-hook.sh"), path, generated]);
  const first = install(worktree);
  const exclude = join(repo, ".git/info/exclude");
  const excludeFirst = readFileSync(exclude, "utf8");
  const second = install(worktree);
  const excludeSecond = readFileSync(exclude, "utf8");
  writeFileSync(join(tracked, ".agents-marker"), "fixture");
  // Set up each refusal in its own worktree, leaving the owner directory read-only.
  const { mkdirSync } = await import("node:fs");
  mkdirSync(join(tracked, ".agents"));
  writeFileSync(join(tracked, ".agents/hooks.json"), "tracked\n");
  git(["add", "-f", ".agents"], tracked);
  mkdirSync(join(differing, ".agents"));
  writeFileSync(join(differing, ".agents/hooks.json"), "different\n");
  const trackedRefusal = install(tracked), differingRefusal = install(differing);
  if ([generate, filter, first, second].some((r) => r.code !== 0) || trackedRefusal.code === 0 || differingRefusal.code === 0) {
    throw new Error("owner scripts did not produce the required capture outcomes");
  }
  const unchanged = before === JSON.stringify(listing(sourceDir));
  if (!unchanged) throw new Error("owner directory listing changed during capture");
  const expected = {
    generate, filter, first, second, trackedRefusal, differingRefusal,
    generated: readFileSync(generated, "utf8"), filtered: readFileSync(filtered, "utf8"),
    guardState: readFileSync(join(worktree, ".agents/tecbot-guard.json"), "utf8"),
    hooksByteEqual: readFileSync(join(worktree, ".agents/hooks.json")).equals(readFileSync(join(sourceDir, "hooks/hooks.json"))),
    excludeFirst: excludeFirst.split("\n"), excludeSecond: excludeSecond.split("\n"),
    ownerFilesUnchanged: unchanged,
  };
  const sources = ["generate-session-settings.sh", "filter-agy-settings.sh", "hooks/install-guard-hook.sh", "session-settings.template.json"];
  const source = Object.fromEntries(sources.map((path) => [path, hash(readFileSync(join(sourceDir, path)))]));
  writeFileSync(resolve(import.meta.dir, "expected.json"), normalize(expected));
  writeFileSync(resolve(import.meta.dir, "source.json"), normalize(source));
  console.log(`capture PASS: owner listing unchanged (${JSON.parse(before).length} files); normalized fixtures written`);
} finally {
  const unchanged = before === JSON.stringify(listing(sourceDir));
  rmSync(rawTemp, { recursive: true, force: true });
  if (!unchanged) throw new Error("owner directory changed; HOLD");
}
