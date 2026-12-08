import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pkg from "../../package.json" with { type: "json" };
import type { DoctorCheck, DoctorEnvelope } from "../../src/cli/doctor.ts";
import type { Env } from "../../src/core/env.ts";
import { git } from "../../src/core/git.ts";
import { resolveProject } from "../../src/core/project.ts";
import { sandbox, type Sandbox } from "../core/helpers/sandbox.ts";
import { installFakeHerdr, type FakeHerdr } from "../herdr/helpers/fake.ts";
import { consumer, map, radiantRoot, writeConfig } from "./helpers/fixture.ts";

const CLI = join(import.meta.dir, "../..", pkg.bin.demerzel);
const SECRET = "fixture-secret-A6f9Z1";
const LABEL = "Doctor fixture";

function run(argv: string[], env: Env, cwd: string) {
  const result = Bun.spawnSync(argv, { cwd, env, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

// Include dotfiles, Git metadata, empty directories, bytes, modes and symlinks.
function tree(path: string): unknown {
  const stat = lstatSync(path);
  if (stat.isDirectory()) return [stat.mode, Object.fromEntries(readdirSync(path).sort().map((name) => [name, tree(join(path, name))]))];
  return [stat.mode, stat.isSymbolicLink() ? readlinkSync(path) : new Bun.CryptoHasher("sha256").update(readFileSync(path)).digest("hex")];
}

describe("doctor", () => {
  let sb: Sandbox;
  let fake: FakeHerdr;
  let bin: string;
  let home: string;
  let radiantFixture: Sandbox;
  let radiant: string;
  let pin: string;

  const gitInEnv = (env: Env, dir: string, ...args: string[]): string => {
    const result = git(dir, args, env);
    if (result.code !== 0) throw new Error(`Fixture git ${args[0]} failed: ${result.stderr}`);
    return result.stdout;
  };
  const gitIn = (dir: string, ...args: string[]) => gitInEnv(sb.env, dir, ...args);
  const config = (root: string) => writeConfig(sb, {
    schema: 1, herdr: { session: "doctor-test", workspace_labels: { [sb.repo]: LABEL } }, radiant: { root },
  });
  const scripts = (claude: string, codex: string) => {
    const command = (name: string, args: string, body: string) => {
      const path = join(bin, name);
      writeFileSync(path, `#!/bin/sh
[ "$*" = "${args}" ] || exit 64
[ -z "$DOCTOR_TEST_PRIVATE" ] || exit 65
${body}
`);
      chmodSync(path, 0o755);
    };
    command("claude", "auth status --json", claude);
    command("codex", "login status", codex);
  };
  const trust = (checkout: string, accepted: boolean) => {
    writeFileSync(join(home, ".claude.json"), JSON.stringify({
      projects: { [checkout]: { hasTrustDialogAccepted: accepted, secret: SECRET } },
    }));
    writeFileSync(join(home, ".codex", "config.toml"), `api_key = "${SECRET}"\n[projects.${JSON.stringify(checkout)}]\ntrust_level = "${accepted ? "trusted" : "untrusted"}" # comment\n`);
  };
  const cli = (...args: string[]) => run([CLI, "doctor", ...args], fake.env, sb.repo);
  const report = (runResult = cli("--json")): DoctorEnvelope => {
    expect(runResult.stderr).toBe("");
    return JSON.parse(runResult.stdout);
  };
  const check = (envelope: DoctorEnvelope, id: string): DoctorCheck => {
    const found = envelope.checks.find((item) => item.id === id);
    if (found === undefined) throw new Error(`doctor omitted check ${id}`);
    return found;
  };

  beforeAll(() => {
    const validators = radiantRoot();
    radiantFixture = sandbox();
    radiant = join(radiantFixture.root, "radiant");
    const localGit = (...args: string[]) => gitInEnv(radiantFixture.env, radiantFixture.root, ...args);
    // Keep the real validator, but give the doctor fixtures their own pin.
    localGit("clone", "--quiet", "--local", "--shared", validators, radiant);
    localGit("-C", radiant, "commit", "--allow-empty", "--quiet", "-m", "doctor fixture pin");
    pin = localGit("-C", radiant, "rev-parse", "HEAD");
  });
  afterAll(() => radiantFixture?.cleanup());

  beforeEach(() => {
    sb = sandbox();
    home = sb.env["HOME"]!;
    bin = join(sb.root, "bin");
    mkdirSync(bin);
    mkdirSync(join(home, ".codex"));
    // An allowlist of executables keeps the host harnesses off PATH.
    for (const name of ["git", "python3", "bun"]) {
      const path = Bun.which(name);
      if (path === null) throw new Error(`Doctor fixture needs ${name}`);
      symlinkSync(path, join(bin, name));
    }
    symlinkSync(CLI, join(bin, "demerzel"));
    sb.env["PATH"] = bin;
    fake = installFakeHerdr(sb.root, { ...sb.env, DOCTOR_TEST_PRIVATE: SECRET }, {
      extraWorkspaces: [{ workspace_id: "w-doctor", label: LABEL }],
    });
    consumer(sb, { map: map({ radiant_revision: pin }) });
    config(radiant);
    scripts(`printf '%s\\n' '{"loggedIn":true,"email":"${SECRET}"}'`, `printf '%s\\n' 'Logged in using an API key - ${SECRET}' >&2`);
    trust(sb.repo, true);
  });
  afterEach(() => sb.cleanup());

  test("AC1 stopped herdr exits 1 and gives the configured start command", () => {
    fake.script({ running: false });
    const result = cli();
    expect(result.code).toBe(1);
    expect(result.stdout).toMatch(/^fail herdr: .*herdr --session doctor-test server/m);
    expect(fake.calls()).toEqual([["--session", "doctor-test", "status", "--json"]]);
  });

  test("AC2 compares both commits, warns only for CI differences and fails without the pin", () => {
    const checkout = join(sb.root, "radiant");
    gitIn(sb.root, "clone", "--quiet", "--local", "--shared", radiant, checkout);
    config(checkout);
    expect(check(report(), "radiant-pin").status).toBe("ok");
    const commit = (file: string) => {
      const path = join(checkout, file);
      mkdirSync(join(path, ".."), { recursive: true });
      writeFileSync(path, "doctor fixture\n");
      gitIn(checkout, "add", "--", file);
      gitIn(checkout, "commit", "-qm", "fixture change");
      return gitIn(checkout, "rev-parse", "HEAD");
    };
    const ci = commit(".github/doctor-fixture.yml");
    const ciResult = cli("--json");
    const warn = check(report(ciResult), "radiant-pin");
    expect(ciResult.code).toBe(0);
    expect(warn).toMatchObject({ status: "warn", fix: expect.stringContaining(pin) });
    for (const text of [ci, pin, "CI-only"]) expect(warn.message).toContain(text);

    const changed = commit("doctor-fixture.md");
    const failure = cli("--json");
    expect(failure.code).toBe(1);
    const fail = check(report(failure), "radiant-pin");
    expect(fail).toMatchObject({ status: "fail", fix: expect.stringContaining(pin) });
    for (const text of [changed, pin]) expect(fail.message).toContain(text);

    const missing = "a".repeat(40);
    writeFileSync(join(sb.repo, ".radiant.json"), JSON.stringify(map({ radiant_revision: missing })));
    const absent = cli("--json");
    expect(absent.code).toBe(1);
    expect(check(report(absent), "radiant-pin")).toMatchObject({
      status: "fail", message: expect.stringContaining("does not contain the pin commit"), fix: expect.stringContaining(missing),
    });
  });

  test("AC3 missing and ambiguous workspace labels fail separately and name the configured label", () => {
    fake.script({ extraWorkspaces: [] });
    const missing = cli("--json");
    expect(missing.code).toBe(1);
    expect(check(report(missing), "workspace")).toMatchObject({
      status: "fail", message: expect.stringContaining(`No project workspace labeled "${LABEL}"`), fix: expect.stringContaining("Create"),
    });
    fake.script({ extraWorkspaces: [{ workspace_id: "w2", label: LABEL }, { workspace_id: "w3", label: LABEL }] });
    const ambiguous = cli("--json");
    expect(ambiguous.code).toBe(1);
    expect(check(report(ambiguous), "workspace")).toMatchObject({
      status: "fail", message: expect.stringContaining(`Project workspace label "${LABEL}"`), fix: expect.stringContaining("Rename"),
    });
  });

  test("AC4 checks prerequisites and main checkout trust, and reports unavailable agy checks", () => {
    const linked = join(sb.root, "linked");
    gitIn(sb.repo, "worktree", "add", "--quiet", "--detach", linked, "HEAD");
    const names = ["bun", "git", "python3", "demerzel", "claude-login", "codex-login", "claude-trust", "codex-trust", "workspace"];
    const present = report(run([CLI, "doctor", "--json"], fake.env, linked));
    for (const id of names) expect(check(present, id).status).toBe("ok");
    for (const id of ["agy-login", "agy-trust"]) {
      expect(check(present, id)).toMatchObject({ status: "unknown", fix: expect.any(String) });
    }
    expect(check(present, "agy-shim").status).toBe("unknown");

    scripts(`printf '%s\\n' '{"loggedIn":false}'; exit 1`, "printf '%s\\n' 'Not logged in' >&2; exit 1");
    trust(sb.repo, false);
    const unconfirmed = report();
    for (const id of names.slice(4, 8)) expect(check(unconfirmed, id)).toMatchObject({ status: "warn", fix: expect.any(String) });
    expect(check(unconfirmed, "codex-login").message).toContain("signed out");
    expect(check(unconfirmed, "claude-trust").message).toContain("does not trust");

    scripts("printf '%s\\n' unexpected", "printf '%s\\n' unexpected");
    writeFileSync(join(home, ".claude.json"), "{bad JSON");
    writeFileSync(join(home, ".codex", "config.toml"), "[bad TOML");
    const malformed = report();
    for (const id of names.slice(4, 8)) expect(check(malformed, id)).toMatchObject({ status: "warn", fix: expect.any(String) });

    for (const name of ["git", "python3", "demerzel", "claude", "codex"]) unlinkSync(join(bin, name));
    const absent = report();
    for (const id of ["git", "python3", "demerzel"]) expect(check(absent, id)).toMatchObject({ status: "fail", fix: expect.any(String) });
    for (const id of ["claude-login", "codex-login"]) expect(check(absent, id)).toMatchObject({ status: "warn", fix: expect.any(String) });
  });

  test("AC5 installed symlink reports the package version and a healthy doctor run exits 0", () => {
    const symlink = join(bin, "demerzel");
    expect(run([symlink, "--version"], fake.env, sb.repo)).toEqual({ code: 0, stdout: `${pkg.version}\n`, stderr: "" });
    const result = run([symlink, "doctor"], fake.env, sb.repo);
    expect(result.code).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).not.toMatch(/^fail /m);
    expect(result.stdout).toEndWith("Checks: 11 ok, 0 warn, 0 fail, 3 unknown.\n");
    expect(result.stdout.trimEnd().split("\n")).toHaveLength(15);
  });

  test("AC6 JSON preserves the envelope and gives every warning and failure a fix", () => {
    fake.script({ running: false });
    scripts("exit 1", "exit 1");
    const result = report();
    expect(result).toMatchObject({ ok: true, command: "doctor", tasks: [], refusal: null });
    expect(result.checks).toHaveLength(14);
    expect(new Set(result.checks.map((item) => item.id)).size).toBe(result.checks.length);
    for (const item of result.checks) {
      expect(Object.keys(item).sort()).toEqual(["fix", "id", "message", "status"]);
      expect(item.id).toMatch(/^[a-z0-9-]+$/);
      expect(item.message.length).toBeGreaterThan(0);
      expect(["ok", "warn", "fail", "unknown"]).toContain(item.status);
      if (item.status === "warn" || item.status === "fail") expect(item.fix).toMatch(/\S/);
    }
  });

  test("AC7 doctor leaves HOME, config, project, registry and herdr state byte-identical", () => {
    const registry = resolveProject(sb.repo, sb.env)!.dir;
    mkdirSync(join(registry, "tasks"), { recursive: true });
    writeFileSync(join(registry, "tasks", "existing.json"), '{"fixture":true}\n');
    const snapshot = () => [home, sb.configHome, sb.repo, sb.stateHome].map(tree);
    const before = snapshot();
    const herdrBefore = fake.state();
    const env = { ...fake.env, BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0" };
    expect(run([CLI, "doctor"], env, sb.repo).code).toBe(0);
    expect(snapshot()).toEqual(before);
    expect(fake.state()).toEqual(herdrBefore);
    expect(fake.calls()).toEqual([
      ["--session", "doctor-test", "status", "--json"],
      ["--session", "doctor-test", "api", "snapshot"],
    ]);
  });

  test("AC8 successful and malformed harness data stays private in both English outputs", () => {
    const verify = () => {
      for (const args of [[], ["--json"]]) {
        const result = cli(...args);
        expect(result.code).toBe(0);
        expect(result.stderr).toBe("");
        for (const marker of [SECRET, home, ".claude.json", "config.toml", "próximo", "recusa", "não"]) expect(result.stdout).not.toContain(marker);
        expect(result.stdout).toContain("Claude Code");
        expect(result.stdout).toContain("Codex");
      }
    };
    verify();
    scripts(`printf '%s\\n' '${SECRET}' >&2; exit 2`, `printf '%s\\n' '${SECRET}' >&2; exit 2`);
    writeFileSync(join(home, ".claude.json"), SECRET);
    writeFileSync(join(home, ".codex", "config.toml"), SECRET);
    verify();
    expect(check(report(), "claude-login").message).toBe("Could not confirm Claude Code login.");
    expect(check(report(), "codex-trust").message).toBe("Could not confirm Codex trust for the main checkout.");
  });

  test("AC9 unknown flags refuse with exit 2 and no probes", () => {
    const result = cli("--unknown");
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("usage-invalid");
    expect(result.stderr).toContain("demerzel doctor [--json]");
    const json = cli("--json", "--timeout");
    expect(json.code).toBe(2);
    expect(report(json)).toMatchObject({ ok: false, command: "doctor", checks: [], refusal: { code: "usage-invalid" } });
    expect(fake.calls()).toEqual([]);
  });
});
