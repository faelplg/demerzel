import { afterEach, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { writeAgySettings, installGuard, checkGuard } from "../../src/herdr/agy/index.ts";
import { guardState, policy } from "../../src/herdr/agy/policy.ts";
import * as ts from "typescript/unstable/ast";
import golden from "./fixtures/agy/expected.json";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
function temp() { const root = realpathSync(mkdtempSync(join(tmpdir(), "dmz-agy-test-"))); roots.push(root); return root; }
const digest = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
function snapshot(dir: string): unknown {
  return readdirSync(dir).sort().map((name) => {
    const path = join(dir, name), stat = lstatSync(path);
    return [name, stat.isDirectory() ? snapshot(path) : stat.isSymbolicLink() ? ["symlink", readlinkSync(path)] : readFileSync(path).toString("base64")];
  });
}
function setup() {
  const root = temp(), worktree = join(root, "repo"), guardDir = join(root, "guard"), home = join(root, "home");
  mkdirSync(worktree); mkdirSync(guardDir);
  const env = { ...process.env, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null" };
  function git(args: string[]) {
    const result = Bun.spawnSync(["git", "-c", "core.hooksPath=/dev/null", ...args], { cwd: worktree, env, stdout: "pipe", stderr: "pipe" });
    if (result.exitCode !== 0) throw new Error(result.stderr.toString());
    return result.stdout.toString().trim();
  }
  git(["init"]);
  // A deliberately noncanonical JSON file proves copying, rather than reserializing.
  writeFileSync(join(guardDir, "hooks.json"), '{ "fixture": [1, 2] }\n\n');
  writeFileSync(join(guardDir, "agy-guard.py"), "#!/usr/bin/python3\n# Fixture only, never executed.\n", { mode: 0o755 });
  const file = join(root, "logs/task/agy-settings.json");
  const settings = { file, worktree, home, trustedWorkspaces: [] as string[] };
  const install = (autoApprove = false) => installGuard({ worktree, guardDir, autoApprove, env });
  const prepare = (autoApprove = false) => {
    expect(writeAgySettings(settings).ok).toBe(true);
    const result = install(autoApprove);
    if (!result.ok) throw new Error(result.message);
    return { worktree, guardDir, hooksSha256: result.hooksSha256, autoApprove, settingsFile: file, settingsSha256: digest(file) };
  };
  return { root, worktree, guardDir, home, env, git, file, settings, install, prepare };
}
function failure(result: { ok: boolean; message?: string; step?: string }, path: string, step?: string) {
  expect(result.ok).toBe(false);
  expect(result.message).toContain(path);
  if (step) expect(result.step).toBe(step);
}

describe("agy settings and captured parity (K1, K2, F1, F2)", () => {
  test("writes the captured filtered bytes, with #113's sandbox changes, into a new log directory; catches policy, order, filter and mkdir drift", () => {
    const f = setup();
    const captured = JSON.parse(golden.generated) as Record<string, unknown>;
    const filtered = Object.fromEntries(Object.entries(captured).filter(([key]) => !/^tecbot/i.test(key)));
    expect(JSON.stringify(filtered, null, 2) + "\n").toBe(golden.filtered);
    // Deliberate departures from the owner tool's capture (#113): Default mode,
    // proceed-in-sandbox, and no command allow. Everything else must match.
    const { agentMode: _captured, ...rest } = JSON.parse(golden.filtered) as Record<string, unknown> & { permissions: Record<string, unknown> };
    const departed = JSON.stringify({ agentMode: "", toolPermission: "proceed-in-sandbox", ...rest, permissions: { ...rest.permissions, allow: [] } }, null, 2) + "\n";
    let expected = departed.replaceAll("<WORKTREE>", f.worktree).replaceAll("<HOME>", f.home);
    const trustedWorkspaces = (filtered["trustedWorkspaces"] as string[]).filter((p) => p !== "<WORKTREE>").map((placeholder, index) => {
      const path = join(f.root, `trusted-${index}`);
      expected = expected.replaceAll(placeholder, path);
      return path;
    });
    expect(existsSync(dirname(f.file))).toBe(false);
    expect(writeAgySettings({ ...f.settings, trustedWorkspaces }).ok).toBe(true);
    expect(readFileSync(f.file, "utf8")).toBe(expected);
    expect(Object.keys(JSON.parse(expected)).some((key) => /^tecbot/i.test(key))).toBe(false);
    expect(readdirSync(dirname(f.file))).toEqual(["agy-settings.json"]);
    expect(golden.ownerFilesUnchanged).toBe(true);
    expect([golden.generate, golden.filter, golden.first, golden.second].map((r) => r.code)).toEqual([0, 0, 0, 0]);
  });
  test("keeps agy's commands inside its sandbox; catches Auto mode or a command allow, which let a BypassSandbox retry run outside it (#113)", () => {
    const f = setup();
    expect(writeAgySettings(f.settings).ok).toBe(true);
    const written = JSON.parse(readFileSync(f.file, "utf8")) as { agentMode: unknown; toolPermission: unknown; permissions: { allow: string[]; ask: string[]; deny: string[] } };
    expect(written.agentMode).toBe("");
    expect(written.toolPermission).toBe("proceed-in-sandbox");
    expect(written.permissions.allow.filter((rule) => rule.startsWith("command("))).toEqual([]);
    expect(written.permissions.deny).toContain("command(sudo)");
  });
  test("resolves worktree symlinks and appends only when absent; catches duplicate or nonphysical trust paths", () => {
    const f = setup(), alias = join(f.root, "alias"); symlinkSync(f.worktree, alias);
    expect(writeAgySettings({ ...f.settings, worktree: alias, trustedWorkspaces: [f.home, f.worktree] }).ok).toBe(true);
    expect(JSON.parse(readFileSync(f.file, "utf8")).trustedWorkspaces).toEqual([f.home, f.worktree]);
  });
  test("substitutes home literally even with replacement metacharacters; catches a malformed ssh deny path", () => {
    const f = setup(), home = join(f.root, "$&-home");
    expect(writeAgySettings({ ...f.settings, home }).ok).toBe(true);
    expect(JSON.parse(readFileSync(f.file, "utf8")).permissions.deny.at(-1)).toBe(`write_file(${home}/.ssh)`);
  });
  for (const home of ["", "relative"]) test(`refuses home ${JSON.stringify(home)} before writes; catches unsafe ssh deny substitution`, () => {
    const f = setup(); writeFileSync(join(f.root, "existing"), "unchanged");
    const before = snapshot(f.root);
    failure(writeAgySettings({ ...f.settings, file: join(f.root, "existing"), home }), "home");
    expect(snapshot(f.root)).toEqual(before);
  });
  test("refuses a case-insensitive tecbot policy key without replacing settings; catches future unfiltered policy additions", () => {
    const f = setup(); writeFileSync(join(f.root, "existing"), "unchanged");
    Object.defineProperty(policy, "TeCbOtUnexpected", { value: true, enumerable: true, configurable: true });
    try {
      const before = snapshot(f.root);
      failure(writeAgySettings({ ...f.settings, file: join(f.root, "existing") }), "tecbot");
      expect(snapshot(f.root)).toEqual(before);
    } finally { Reflect.deleteProperty(policy, "TeCbOtUnexpected"); }
  });
  test("keeps an existing file on realpath or filesystem failure and removes temporary files; catches nonatomic truncation", () => {
    const f = setup(), existing = join(f.root, "existing"); writeFileSync(existing, "unchanged");
    failure(writeAgySettings({ ...f.settings, file: existing, worktree: join(f.root, "missing") }), existing);
    expect(readFileSync(existing, "utf8")).toBe("unchanged");
    const directory = join(f.root, "destination"); mkdirSync(directory); writeFileSync(join(directory, "sentinel"), "keep");
    failure(writeAgySettings({ ...f.settings, file: directory }), directory);
    expect(readFileSync(join(directory, "sentinel"), "utf8")).toBe("keep");
    expect(readdirSync(f.root).some((p) => p.startsWith(".agy-settings-"))).toBe(false);
    chmodSync(f.root, 0o500);
    try { failure(writeAgySettings({ ...f.settings, file: existing }), existing); }
    finally { chmodSync(f.root, 0o700); }
    expect(readFileSync(existing, "utf8")).toBe("unchanged");
  });
});

describe("guard installation and captured parity (K3, K5, F3)", () => {
  test("copies hook bytes, hashes them and installs true/false state with one common exclude line; catches reserialization, duplicates and ignored autoApprove", () => {
    const f = setup(), first = f.install(true);
    expect(first).toEqual({ ok: true, hooksSha256: digest(join(f.guardDir, "hooks.json")) });
    expect(readFileSync(join(f.worktree, ".agents/hooks.json"))).toEqual(readFileSync(join(f.guardDir, "hooks.json")));
    expect(golden.hooksByteEqual).toBe(true);
    expect(readFileSync(join(f.worktree, ".agents/tecbot-guard.json"), "utf8")).toBe(golden.guardState);
    expect(f.install(false).ok).toBe(true);
    expect(readFileSync(join(f.worktree, ".agents/tecbot-guard.json"), "utf8")).toBe(guardState(false));
    const exclude = readFileSync(join(f.worktree, ".git/info/exclude"), "utf8");
    expect(exclude.split("\n").filter((line) => line === ".agents/")).toHaveLength(1);
    expect(golden.excludeFirst).toEqual(golden.excludeSecond);
    expect(golden.excludeSecond.filter((line) => line === ".agents/")).toHaveLength(1);
    expect(f.git(["status", "--porcelain", "--", ".agents"])).toBe("");
  });
  test("uses the common exclude for a linked worktree and preserves an unterminated prior line; catches per-worktree exclude writes", () => {
    const f = setup();
    f.git(["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "--allow-empty", "-m", "fixture"]);
    const linked = join(f.root, "linked"); f.git(["worktree", "add", "--detach", linked]);
    writeFileSync(join(f.worktree, ".git/info/exclude"), "prior");
    expect(installGuard({ worktree: linked, guardDir: f.guardDir, autoApprove: false, env: f.env }).ok).toBe(true);
    expect(readFileSync(join(f.worktree, ".git/info/exclude"), "utf8")).toBe("prior\n.agents/\n");
  });
  for (const kind of ["symlink", "dangling", "directory"]) test(`refuses unsafe exclude ${kind}; catches writes through a linked or nonregular git exclude`, () => {
    const f = setup(), exclude = join(f.worktree, ".git/info/exclude"), target = join(f.root, "outside-exclude");
    rmSync(exclude);
    if (kind === "directory") mkdirSync(exclude);
    else {
      if (kind === "symlink") writeFileSync(target, "outside target must stay unchanged\n");
      symlinkSync(target, exclude);
    }
    const before = snapshot(f.root);
    const result = f.install();
    if (kind === "symlink") expect(readFileSync(target, "utf8")).toBe("outside target must stay unchanged\n");
    if (kind === "dangling") expect(existsSync(target)).toBe(false);
    expect(result).toEqual({ ok: false, step: "existing-exclude", message: `${exclude}: expected a regular file, found ${kind === "directory" ? "a directory" : "a symlink"}` });
    expect(snapshot(f.root)).toEqual(before);
  });
  // #89: lstat on info/exclude follows a symlinked info directory, so the
  // directory itself must be checked before mkdir or append.
  for (const kind of ["symlink", "dangling", "file"]) test(`refuses unsafe git info ${kind} before writes; catches exclude writes outside the Git directory`, () => {
    const f = setup(), info = join(f.worktree, ".git/info"), outside = join(f.root, "outside-info");
    rmSync(info, { recursive: true });
    if (kind === "file") writeFileSync(info, "not a directory\n");
    else {
      if (kind === "symlink") { mkdirSync(outside); writeFileSync(join(outside, "keep"), "outside directory must stay unchanged\n"); }
      symlinkSync(outside, info);
    }
    const before = snapshot(f.root);
    const result = f.install();
    expect(result).toEqual({ ok: false, step: "existing-exclude", message: `${info}: expected a real directory, found ${kind === "file" ? "a regular file" : "a symlink"}` });
    expect(snapshot(f.root)).toEqual(before);
  });
  for (const kind of ["regular", "missing", "missing-file"]) test(`installs with ${kind} exclude idempotently; catches lost creation or newline preservation`, () => {
    const f = setup(), exclude = join(f.worktree, ".git/info/exclude");
    if (kind === "regular") writeFileSync(exclude, "prior");
    else if (kind === "missing-file") rmSync(exclude);
    else rmSync(dirname(exclude), { recursive: true });
    expect(f.install().ok).toBe(true);
    const first = readFileSync(exclude, "utf8");
    expect(first).toBe(kind === "regular" ? "prior\n.agents/\n" : ".agents/\n");
    expect(f.install().ok).toBe(true);
    expect(readFileSync(exclude, "utf8")).toBe(first);
    expect(first.split("\n").filter((line) => line === ".agents/")).toHaveLength(1);
  });
  for (const kind of ["tracked", "differing"] as const) test(`refuses captured ${kind} agents without writes; catches removed collision refusal`, () => {
    const f = setup(); mkdirSync(join(f.worktree, ".agents"));
    writeFileSync(join(f.worktree, ".agents/hooks.json"), "different\n");
    if (kind === "tracked") f.git(["add", "-f", ".agents"]);
    const before = snapshot(f.root);
    failure(f.install(), ".agents", kind === "tracked" ? "tracked-agents" : "existing-hooks");
    expect(snapshot(f.root)).toEqual(before);
    const captured = kind === "tracked" ? golden.trackedRefusal : golden.differingRefusal;
    expect(captured.code).toBe(1); expect(captured.stderr).toContain(kind === "tracked" ? "tracks .agents/" : "exists and differs");
  });
  for (const kind of ["missing-script", "nonexecutable", "missing-hooks", "directory-script", "symlink-script", "directory-hooks", "symlink-hooks"] as const) test(`refuses ${kind} before writes; catches unchecked guard sources`, () => {
    const f = setup(), script = join(f.guardDir, "agy-guard.py"), hooks = join(f.guardDir, "hooks.json");
    if (kind === "nonexecutable") chmodSync(script, 0o644);
    else if (kind === "missing-hooks" || kind === "directory-hooks") { rmSync(hooks); if (kind === "directory-hooks") mkdirSync(hooks); }
    else if (kind === "symlink-hooks") { const real = join(f.root, "real-hooks.json"); renameSync(hooks, real); symlinkSync(real, hooks); }
    else { rmSync(script); if (kind === "directory-script") mkdirSync(script); if (kind === "symlink-script") symlinkSync(hooks, script); }
    const before = snapshot(f.root);
    failure(f.install(), kind.includes("hooks") ? hooks : script, "guard-source");
    expect(snapshot(f.root)).toEqual(before);
  });
  for (const target of ["directory", "hooks", "dangling-hooks", "state", "dangling-state"]) test(`refuses symlinked destination ${target} before writes; catches outside-worktree write-through`, () => {
    const f = setup(), outside = join(f.root, "outside"); mkdirSync(outside);
    const agents = join(f.worktree, ".agents");
    const outsideHooks = join(outside, "hooks.json"), outsideState = join(outside, "state.json");
    writeFileSync(outsideHooks, readFileSync(join(f.guardDir, "hooks.json")));
    writeFileSync(outsideState, "outside state must stay untouched");
    if (target === "directory") symlinkSync(outside, agents);
    else {
      mkdirSync(agents);
      const hooks = target.includes("hooks");
      symlinkSync(target.startsWith("dangling") ? join(outside, "missing") : hooks ? outsideHooks : outsideState,
        join(agents, hooks ? "hooks.json" : "tecbot-guard.json"));
    }
    const before = snapshot(f.root);
    failure(f.install(), agents, target === "directory" ? "existing-directory" : target.includes("hooks") ? "existing-hooks" : "existing-state");
    expect(snapshot(f.root)).toEqual(before);
  });
  for (const target of ["directory", "hooks", "state"]) test(`refuses nonregular destination ${target} before writes; catches unsupported destination types`, () => {
    const f = setup(), agents = join(f.worktree, ".agents");
    if (target === "directory") writeFileSync(agents, "not a directory");
    else { mkdirSync(agents); mkdirSync(join(agents, target === "hooks" ? "hooks.json" : "tecbot-guard.json")); }
    const before = snapshot(f.root);
    failure(f.install(), agents); expect(snapshot(f.root)).toEqual(before);
  });
  test("prefixes custom refusal paths once; catches duplicated path diagnostics", () => {
    const f = setup(), agents = join(f.worktree, ".agents"), hooks = join(agents, "hooks.json");
    mkdirSync(agents); writeFileSync(hooks, "different");
    const result = f.install(); failure(result, hooks);
    if (!result.ok) expect(result.message).toBe(`${hooks}: exists and differs`);
    const input = f.prepare;
    rmSync(hooks); const check = input(); writeFileSync(f.file, "[]");
    expect(checkGuard(check)).toEqual({ ok: false, step: "check", message: `${f.file}: expected a JSON object` });
  });
  test("stops at git status failure after flag write; catches success despite visible agents", () => {
    const f = setup(), shim = join(f.root, "bin"); mkdirSync(shim);
    writeFileSync(join(shim, "git"), `#!/bin/sh\ncase "$1" in\nls-files) exit 0;;\nrev-parse) printf '%s\\n' "$PWD/.git";;\nstatus) printf '?? .agents/\\n';;\nesac\n`, { mode: 0o755 });
    const result = installGuard({ worktree: f.worktree, guardDir: f.guardDir, autoApprove: false, env: { ...f.env, PATH: shim } });
    failure(result, ".agents", "status");
    expect(readFileSync(join(f.worktree, ".agents/tecbot-guard.json"), "utf8")).toBe(guardState(false));
  });
  test("refuses a common Git directory lookup failure before writes, naming the worktree; catches late or misattributed lookup errors", () => {
    const f = setup(), shim = join(f.root, "bin"); mkdirSync(shim);
    writeFileSync(join(shim, "git"), `#!/bin/sh\ncase "$1" in\nls-files) exit 0;;\nrev-parse) echo "no common dir" >&2; exit 1;;\nesac\n`, { mode: 0o755 });
    const before = snapshot(f.root);
    const result = installGuard({ worktree: f.worktree, guardDir: f.guardDir, autoApprove: false, env: { ...f.env, PATH: shim } });
    expect(result).toEqual({ ok: false, step: "existing-exclude", message: `${f.worktree}: git common directory failed: no common dir` });
    expect(snapshot(f.root)).toEqual(before);
  });
  test("stops at an exclude write failure before the flag, naming the exclude; catches writes after a failed exclude", () => {
    const f = setup(), exclude = join(f.worktree, ".git/info/exclude");
    chmodSync(exclude, 0o444);
    try {
      const result = f.install();
      failure(result, exclude, "exclude");
      expect(result.ok ? "" : result.message).toStartWith(`${exclude}: `);
      expect(existsSync(join(f.worktree, ".agents/tecbot-guard.json"))).toBe(false);
    } finally { chmodSync(exclude, 0o644); }
  });
  test("names the info directory when creating it fails; catches misattributed mkdir errors", () => {
    const f = setup(), git = join(f.worktree, ".git"), info = join(git, "info");
    rmSync(info, { recursive: true }); chmodSync(git, 0o555);
    try {
      const result = f.install();
      failure(result, info, "exclude");
      expect(result.ok ? "" : result.message).toStartWith(`${info}: `);
      expect(existsSync(join(f.worktree, ".agents/tecbot-guard.json"))).toBe(false);
    } finally { chmodSync(git, 0o755); }
  });
  test("stops at a Git listing error without later writes; catches errors treated as untracked", () => {
    const f = setup(); rmSync(join(f.worktree, ".git"), { recursive: true });
    const before = snapshot(f.root); failure(f.install(), ".agents", "tracked-agents"); expect(snapshot(f.root)).toEqual(before);
  });
  test("stops at destination and exclude failures before flag writes; catches out-of-order installation", () => {
    const f = setup(); writeFileSync(join(f.worktree, ".agents"), "block mkdir");
    failure(f.install(), ".agents", "existing-directory");
    rmSync(join(f.worktree, ".agents"));
    rmSync(join(f.worktree, ".git/info/exclude")); mkdirSync(join(f.worktree, ".git/info/exclude"));
    failure(f.install(), "exclude", "existing-exclude");
    expect(existsSync(join(f.worktree, ".agents"))).toBe(false);
  });
});

describe("read-only guard integrity (K4, K6)", () => {
  test("checks a complete installation without effects; catches check writes or success without integrity", () => {
    const f = setup(), input = f.prepare(); const before = snapshot(f.root);
    expect(checkGuard(input)).toEqual({ ok: true }); expect(snapshot(f.root)).toEqual(before);
  });
  // Fails if checkGuard accepts settings whose bytes differ from the recorded digest.
  test("refuses a settings digest mismatch without writes", () => {
    const f = setup(), input = f.prepare();
    writeFileSync(f.file, readFileSync(f.file, "utf8") + "\n");
    const before = snapshot(f.root);
    expect(checkGuard(input)).toEqual({
      ok: false, step: "check", message: `${f.file}: settings SHA-256 changed`,
    });
    expect(snapshot(f.root)).toEqual(before);
  });
  for (const name of [".agents", ".agents/hooks.json", ".agents/tecbot-guard.json", "settings", "script"]) {
    for (const change of ["symlink", "missing"]) test(`refuses ${change} ${name} read-only; catches followed links or absent guard acceptance`, () => {
      const f = setup(), input = f.prepare();
      const path = name === "settings" ? f.file : name === "script" ? join(f.guardDir, "agy-guard.py") : join(f.worktree, name);
      const moved = join(f.root, "moved"); renameSync(path, moved);
      if (change === "symlink") symlinkSync(moved, path);
      // Snapshot after the deliberate corruption proves the check causes no writes.
      const before = snapshot(f.root); failure(checkGuard(input), path); expect(snapshot(f.root)).toEqual(before);
    });
  }
  for (const name of ["hooks", "flag", "flag-format", "settings-array", "settings-null", "settings-invalid", "settings-tecbot", "script-mode", "settings-directory", "script-directory"]) test(`refuses changed ${name}; catches integrity validation bypass`, () => {
    const f = setup(), input = f.prepare(); let path: string;
    if (name === "hooks") { path = join(f.worktree, ".agents/hooks.json"); writeFileSync(path, "changed"); }
    else if (name.startsWith("flag")) { path = join(f.worktree, ".agents/tecbot-guard.json"); writeFileSync(path, name === "flag" ? guardState(true) : '{"autoApproveAllowlist":false}'); }
    else if (name.startsWith("script")) { path = join(f.guardDir, "agy-guard.py"); if (name === "script-mode") chmodSync(path, 0o644); else { rmSync(path); mkdirSync(path); } }
    else { path = f.file; const text: Record<string, string> = { "settings-array": "[]", "settings-null": "null", "settings-invalid": "{", "settings-tecbot": '{"TeCbOtKey":true}' }; if (name === "settings-directory") { rmSync(path); mkdirSync(path); } else writeFileSync(path, text[name]!); }
    const before = snapshot(f.root); failure(checkGuard(input), path); expect(snapshot(f.root)).toEqual(before);
  });
  test("returns the first failure naming its file; catches skipped hooks before a later bad flag", () => {
    const f = setup(), input = f.prepare(); writeFileSync(join(f.worktree, ".agents/hooks.json"), "changed"); rmSync(join(f.worktree, ".agents/tecbot-guard.json"));
    failure(checkGuard(input), ".agents/hooks.json");
  });
});

function policyLiterals(text: string): string[] {
  const scanner = ts.createScanner(true, ts.LanguageVariant.Standard, text);
  const K = ts.SyntaxKind;
  const literals = new Set([K.StringLiteral, K.NoSubstitutionTemplateLiteral, K.TemplateHead, K.TemplateMiddle, K.TemplateTail, K.RegularExpressionLiteral]);
  const expressionEnds = new Set([K.Identifier, K.PrivateIdentifier, K.NumericLiteral, K.BigIntLiteral, K.StringLiteral,
    K.NoSubstitutionTemplateLiteral, K.TemplateTail, K.RegularExpressionLiteral, K.TrueKeyword, K.FalseKeyword,
    K.NullKeyword, K.ThisKeyword, K.SuperKeyword, K.CloseParenToken, K.CloseBracketToken, K.CloseBraceToken,
    K.PlusPlusToken, K.MinusMinusToken]);
  const controls = new Set([K.IfKeyword, K.WhileKeyword, K.ForKeyword, K.WithKeyword, K.SwitchKeyword, K.CatchKeyword]);
  const parens: boolean[] = [], templates: number[] = [];
  const found: string[] = [];
  let canEnd = false, previous = K.Unknown, depth = 0;
  for (let token = scanner.scan(); token !== K.EndOfFile; token = scanner.scan()) {
    if ((token === K.SlashToken || token === K.SlashEqualsToken) && !canEnd) token = scanner.reScanSlashToken();
    if (token === K.CloseBraceToken && templates.at(-1) === depth) token = scanner.reScanTemplateToken(false);
    if (token === K.TemplateHead) templates.push(depth);
    if (token === K.TemplateTail) templates.pop();
    if (token === K.OpenBraceToken) depth++;
    if (token === K.CloseBraceToken) depth--;
    if (literals.has(token)) {
      const value = (token === K.RegularExpressionLiteral ? scanner.getTokenText() : scanner.getTokenValue()).replace(/\\([().])/g, "$1");
      if (/command\(|write_file\(|tecbot-guard\.json|autoApproveAllowlist|TECBOT_AGY_/.test(value)) found.push(value);
    }
    if (token === K.OpenParenToken) parens.push(controls.has(previous));
    canEnd = expressionEnds.has(token);
    if (token === K.CloseParenToken && parens.pop()) canEnd = false;
    previous = token;
  }
  return found;
}

test("tokenizes literals across division, regex, comments and templates; catches slash ambiguity and skipped interpolated segments", () => {
  const text = [
    '// "command(ignored)"', '/* /TECBOT_AGY_IGNORED/ */',
    'const ratio = a / b; const flag = "autoApproveAllowlist"; // trailing slash /',
    'const pattern = /command\\(git/;', 'if (ok) /TECBOT_AGY_TEST/.test(value);',
    'const message = `prefix ${ { nested: 1 }.nested } write_file(.env)`;',
    'const plain = `tecbot-guard.json`;',
  ].join("\n");
  expect(policyLiterals(text)).toEqual(["autoApproveAllowlist", "/command(git/", "/TECBOT_AGY_TEST/", " write_file(.env)", "tecbot-guard.json"]);
  expect(policyLiterals('const n = a / b / c; // "write_file(ignored)"')).toEqual([]);
});

test("confines policy string and regex literals to policy.ts; catches duplicated settings or guard interface outside its source", () => {
  const src = join(import.meta.dir, "../../src"), offenders: string[] = [];
  function scan(dir: string) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name); if (lstatSync(path).isDirectory()) { scan(path); continue; }
      if (!path.endsWith(".ts") || path === join(src, "herdr/agy/policy.ts")) continue;
      if (policyLiterals(readFileSync(path, "utf8")).length) offenders.push(relative(src, path));
    }
  }
  scan(src); expect(offenders).toEqual([]);
});

test("keeps captured fixtures free of private paths and source metadata; catches path leaks and capture-date drift", () => {
  for (const name of ["expected.json", "source.json"]) {
    const text = readFileSync(join(import.meta.dir, "fixtures/agy", name), "utf8");
    for (const forbidden of ["/private/", "/var/folders/", "/Users/", "/home/", ".local/share", "dmz-agy-capture-"]) expect(text).not.toContain(forbidden);
  }
  const source = JSON.parse(readFileSync(join(import.meta.dir, "fixtures/agy/source.json"), "utf8")) as Record<string, unknown>;
  expect(Object.keys(source).sort()).toEqual(["filter-agy-settings.sh", "generate-session-settings.sh", "hooks/install-guard-hook.sh", "session-settings.template.json"]);
  for (const digest of Object.values(source)) expect(digest).toMatch(/^[0-9a-f]{64}$/);
});
