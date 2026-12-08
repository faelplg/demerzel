import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, symlinkSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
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
  const commit = (checkout: string, file: string) => {
    const path = join(checkout, file);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, "doctor fixture\n");
    gitIn(checkout, "add", "--", file);
    gitIn(checkout, "commit", "-qm", "fixture change");
    return gitIn(checkout, "rev-parse", "HEAD");
  };
  const config = (root: string, label = LABEL) => writeConfig(sb, {
    schema: 1, herdr: { session: "doctor-test", workspace_labels: { [sb.repo]: label } }, radiant: { root },
  });
  const cloneRadiant = (): string => {
    const checkout = join(sb.root, "radiant");
    gitIn(sb.root, "clone", "--quiet", "--local", "--shared", radiant, checkout);
    config(checkout);
    return checkout;
  };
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

  // Protects: the configured herdr probe and start command.
  // Fails if stopped herdr is accepted or the fix loses the session or server command.
  test("AC1 stopped herdr exits 1 and gives the configured start command", () => {
    fake.script({ running: false });
    const result = cli();
    expect(result.code).toBe(1);
    expect(result.stdout).toMatch(/^fail herdr: .*herdr --session doctor-test server/m);
    expect(fake.calls()).toEqual([["--session", "doctor-test", "status", "--json"]]);
  });

  // Protects: pin equality, CI-only warnings, non-CI failures and absent pins.
  // Fails if doctor misclassifies the comparison, or omits either commit or the fix.
  test("AC2 compares both commits, warns only for CI differences and fails without the pin", () => {
    const checkout = cloneRadiant();
    expect(check(report(), "radiant-pin").status).toBe("ok");
    const ci = commit(checkout, ".github/doctor-fixture.yml");
    const ciResult = cli("--json");
    const warn = check(report(ciResult), "radiant-pin");
    expect(ciResult.code).toBe(0);
    expect(warn).toMatchObject({ status: "warn", fix: expect.stringContaining(pin) });
    for (const text of [ci, pin, "CI-only"]) expect(warn.message).toContain(text);

    const changed = commit(checkout, "doctor-fixture.md");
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

  // Protects: separate workspace failures with a private checkout reference in both formats.
  // Fails if a failure loses its label or fix, or includes an absolute checkout path.
  test("AC3 missing and ambiguous workspace labels report only a private checkout reference", () => {
    const verify = (fixtureHome: string | undefined, shown: string, message: string, fix: string) => {
      const env = { ...fake.env, HOME: fixtureHome };
      const result = run([CLI, "doctor", "--json"], env, sb.repo);
      expect(result.code).toBe(1);
      const item = check(report(result), "workspace");
      expect(item.status).toBe("fail");
      expect(item.message).toContain(message);
      expect(item.fix).toContain(fix);
      expect(item.message).toContain(`for ${shown} `);
      expect(item.fix).toContain(shown);
      const text = run([CLI, "doctor"], env, sb.repo);
      expect(text.code).toBe(1);
      expect(text.stdout).toContain(item.message);
      expect(text.stdout).toContain(item.fix!);
      for (const output of [result.stdout, text.stdout]) {
        expect(output).not.toContain(sb.repo);
        if (fixtureHome) expect(output).not.toContain(fixtureHome);
      }
    };
    fake.script({ extraWorkspaces: [] });
    verify(sb.root, "~/project", `No project workspace labeled "${LABEL}"`, "Create");
    verify(sb.repo, "~", `No project workspace labeled "${LABEL}"`, "Create");
    fake.script({ extraWorkspaces: [{ workspace_id: "w2", label: LABEL }, { workspace_id: "w3", label: LABEL }] });
    verify(sb.root, "~/project", `Project workspace label "${LABEL}"`, "Rename");
    verify(sb.repo.slice(0, -1), "project", `Project workspace label "${LABEL}"`, "Rename");
    verify(undefined, "project", `Project workspace label "${LABEL}"`, "Rename");
  });

  // Protects: HOME=/ uses only the checkout directory name in both outputs.
  // Fails if the root is treated as an ordinary home prefix.
  test("workspace checkout reference uses the directory name with HOME at root", () => {
    const env = { ...fake.env, HOME: "/", BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0", CLAUDE_CONFIG_DIR: home, CODEX_HOME: home };
    fake.script({ extraWorkspaces: [] });
    for (const args of [[], ["--json"]]) {
      const result = run([CLI, "doctor", ...args], env, sb.repo);
      expect(result.code).toBe(1);
      expect(result.stdout).toContain("for project ");
      expect(result.stdout).toContain("map project in herdr.workspace_labels");
      expect(result.stdout).not.toContain(sb.repo);
    }
  });

  // Protects: configured labels are rendered verbatim in both failure cases.
  // Fails if checkout redaction also rewrites the label or its escaped text.
  test("workspace checkout reference leaves checkout-shaped labels intact", () => {
    const env = { ...fake.env, HOME: sb.root };
    for (const label of [`${sb.repo}-ws`, `${sb.repo}-"ws`, sb.repo]) {
      config(radiant, label);
      fake.script({ extraWorkspaces: [] });
      const missing = check(report(run([CLI, "doctor", "--json"], env, sb.repo)), "workspace");
      expect(missing.status).toBe("fail");
      expect(missing.message).toBe(`No project workspace labeled ${JSON.stringify(label)} for ~/project (source: herdr.workspace_labels for ~/project).`);
      fake.script({ extraWorkspaces: [{ workspace_id: "w2", label }, { workspace_id: "w3", label }] });
      const ambiguous = check(report(run([CLI, "doctor", "--json"], env, sb.repo)), "workspace");
      expect(ambiguous.status).toBe("fail");
      expect(ambiguous.message).toBe(`Project workspace label ${JSON.stringify(label)} for ~/project matches: w2, w3.`);
    }
  });

  // Protects: positive and negative prerequisites and trust for the main checkout.
  // Fails if unavailable or malformed evidence returns ok, or linked checkout trust is used.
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

  // Protects: a healthy installation through the executable symlink.
  // Fails if the shebang, package version, healthy exit or text summary breaks.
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

  // Protects: the JSON envelope and a fix for every warning or failure.
  // Fails if a check disappears, duplicates an ID or loses a required field or fix.
  test("AC6 JSON preserves the envelope and gives every warning and failure a fix", () => {
    fake.script({ running: false });
    scripts("exit 1", "exit 1");
    const result = report();
    expect(Object.keys(result).sort()).toEqual(["checks", "command", "ok", "refusal", "tasks"]);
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

  // Protects: the read-only guarantee at an exact pin and a revision mismatch.
  // Fails if doctor changes HOME, config, project, registry, herdr or either Radiant checkout state.
  test("AC7 doctor leaves both Radiant revisions and local state byte-identical", () => {
    const checkout = cloneRadiant();
    const registry = resolveProject(sb.repo, sb.env)!.dir;
    mkdirSync(join(registry, "tasks"), { recursive: true });
    writeFileSync(join(registry, "tasks", "existing.json"), '{"fixture":true}\n');
    const snapshot = () => [home, sb.configHome, sb.repo, sb.stateHome, checkout].map(tree);
    const herdrBefore = fake.state();
    const env = { ...fake.env, BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0" };
    const verify = (expected: "ok" | "warn", ageSeconds: number) => {
      // Stale cached stat data gives Git a reason to rewrite the index even
      // though the file content is unchanged and the checkout stays clean.
      const stale = new Date(Date.now() - ageSeconds * 1000);
      utimesSync(join(checkout, "validators", "check_project.py"), stale, stale);
      const before = snapshot();
      const result = run([CLI, "doctor", "--json"], env, sb.repo);
      expect(snapshot()).toEqual(before);
      expect(result.code).toBe(0);
      expect(check(report(result), "radiant-pin").status).toBe(expected);
    };
    verify("ok", 120);
    commit(checkout, ".github/doctor-readonly.yml");
    verify("warn", 240);
    expect(fake.state()).toEqual(herdrBefore);
    expect(fake.calls()).toEqual([
      ["--session", "doctor-test", "status", "--json"],
      ["--session", "doctor-test", "api", "snapshot"],
      ["--session", "doctor-test", "status", "--json"],
      ["--session", "doctor-test", "api", "snapshot"],
    ]);
  });

  // Protects: the privacy boundary and English messages in both output formats.
  // Fails if raw login or trust data leaks, even when the probe or parsing fails.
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

  // Protects: the common usage refusal before probes can run.
  // Fails if doctor accepts an unknown option or probes herdr before refusing.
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

  // Protects: local changes block the CI-only downgrade.
  // Fails if a committed CI-only diff can conceal untracked non-CI files.
  test("F1 CI-only commits with local changes fail", () => {
    const checkout = cloneRadiant();
    const head = commit(checkout, ".github/doctor-fixture.yml");
    writeFileSync(join(checkout, "untracked-doctor-fixture.md"), "local change\n");
    const result = cli("--json");
    const item = check(report(result), "radiant-pin");
    expect(item).toMatchObject({ status: "fail", fix: expect.stringContaining(pin) });
    for (const value of [head, pin, "also has local changes"]) expect(item.message).toContain(value);
    expect(result.code).toBe(1);
  });

  // Protects: a CI-only warning requires at least one changed CI path.
  // Fails if an empty commit can turn a revision mismatch into a warning.
  test("F2 distinct commits with identical trees fail", () => {
    const checkout = cloneRadiant();
    gitIn(checkout, "commit", "--allow-empty", "-qm", "empty fixture commit");
    const head = gitIn(checkout, "rev-parse", "HEAD");
    const result = cli("--json");
    const item = check(report(result), "radiant-pin");
    expect(item).toMatchObject({ status: "fail", fix: expect.stringContaining(pin) });
    for (const value of [head, pin, "trees are identical"]) expect(item.message).toContain(value);
    expect(item.message).not.toContain("CI-only");
    expect(result.code).toBe(1);
  });

  // Protects: Bun must be available to later commands through PATH.
  // Fails if launching with an absolute interpreter hides a missing bun.
  test("F3 missing bun on PATH fails even under a running Bun executable", () => {
    unlinkSync(join(bin, "bun"));
    const result = run([process.execPath, CLI, "doctor", "--json"], fake.env, sb.repo);
    expect(check(report(result), "bun")).toMatchObject({
      status: "fail", message: expect.stringContaining("missing from PATH"), fix: expect.stringContaining("Install Bun"),
    });
    expect(result.code).toBe(1);
  });

  // Protects: the global login result uses HOME for lookup and execution.
  // Fails if a relative PATH entry in the project can shadow either probe,
  // or if the selected probe runs in the project and sees its local settings.
  test("F6 login probes use a neutral cwd for lookup and execution", () => {
    const relativeBin = "project-bin";
    const shadow = join(sb.repo, relativeBin);
    mkdirSync(shadow);
    for (const name of ["claude", "codex"]) {
      writeFileSync(join(shadow, name), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
    }
    scripts(
      `[ "$PWD" = "$HOME" ] || exit 64; printf '%s\\n' '{"loggedIn":true}'`,
      `[ "$PWD" = "$HOME" ] || exit 64; printf '%s\\n' 'Logged in using ChatGPT' >&2`,
    );
    const env = { ...fake.env, PATH: `${relativeBin}:${fake.env["PATH"]}` };
    const result = report(run([CLI, "doctor", "--json"], env, sb.repo));
    for (const id of ["claude-login", "codex-login"]) expect(check(result, id).status).toBe("ok");

    scripts(
      `[ "$PWD" = / ] || exit 64; printf '%s\\n' '{"loggedIn":true}'`,
      `[ "$PWD" = / ] || exit 64; printf '%s\\n' 'Logged in using ChatGPT' >&2`,
    );
    const fallback = report(run([CLI, "doctor", "--json"], { ...fake.env, HOME: undefined }, sb.repo));
    for (const id of ["claude-login", "codex-login"]) expect(check(fallback, id).status).toBe("ok");
  });

  // Protects: Claude Code can identify the caller for its keychain lookup.
  // Fails if the login probe drops USER or the Codex probe receives it.
  test("Claude login preserves keychain USER only for Claude Code", () => {
    scripts(
      `if [ "$USER" = "doctor-fixture-user" ]; then
  printf '%s\\n' '{"loggedIn":true}'
else
  [ -z "\${USER+x}" ] || exit 64
  printf '%s\\n' '{"loggedIn":false}'
  exit 1
fi`,
      `[ -z "\${USER+x}" ] || exit 64; printf '%s\\n' 'Logged in using ChatGPT' >&2`,
    );
    const probe = (USER: string | undefined) => report(run([CLI, "doctor", "--json"], { ...fake.env, USER }, sb.repo));
    const signedIn = probe("doctor-fixture-user");
    expect(check(signedIn, "claude-login").status).toBe("ok");
    expect(check(signedIn, "codex-login").status).toBe("ok");
    for (const missing of [undefined, ""]) {
      expect(check(probe(missing), "claude-login")).toMatchObject({ status: "warn", message: "Claude Code is signed out." });
    }
  });

  // Protects: Python version lookup ignores consumer-local relative PATH entries.
  // Fails if the version probe selects the executable from the consumer cwd.
  test("python3 version lookup ignores a relative consumer PATH entry", () => {
    // This fixture runs only the version probe. Radiant validators use their own lookup.
    writeConfig(sb, { schema: 1 });
    const python = join(bin, "python3");
    unlinkSync(python);
    writeFileSync(python, "#!/bin/sh\nprintf '%s\\n' 'Python 3.10.0'\n", { mode: 0o755 });
    const shadow = join(sb.repo, "project-bin");
    mkdirSync(shadow);
    const marker = join(sb.root, "shadow-called");
    writeFileSync(join(shadow, "python3"), `#!/bin/sh
printf '%s\\n' 'called' > ${JSON.stringify(marker)}
printf '%s\\n' 'Python 3.8.0'
`, { mode: 0o755 });
    const env = { ...fake.env, PATH: `project-bin:${fake.env["PATH"]}` };
    const item = check(report(run([CLI, "doctor", "--json"], env, sb.repo)), "python3");
    expect(item.status).toBe("ok");
    expect(item.message).toContain("Python 3.10.0");
    expect(existsSync(marker)).toBe(false);
  });

  // Protects: a bounded Python probe classifies only a successful, parsed version.
  // Fails if presence alone is accepted or version components are compared as text.
  test.each([
    ["Python 3.8.19", "stdout", 0, "fail"],
    ["Python 3.9.0", "stdout", 0, "ok"],
    ["Python 3.10.0", "stderr", 0, "ok"],
    ["Python 3.13.0rc1", "stdout", 0, "ok"],
    ["Python 3.8.0rc1", "stdout", 0, "fail"],
    ["Python 3.9.0rc1", "stdout", 0, "fail"],
    ["Python 3.9.1b2", "stdout", 0, "ok"],
    ["Python 3.10.0a1", "stdout", 0, "ok"],
    ["Python 3.12.3+", "stdout", 0, "ok"],
    ["Python 2.7.18", "stderr", 0, "fail"],
    ["unrecognized version", "stdout", 0, "unknown"],
    ["Python 3.10.0", "stdout", 1, "unknown"],
  ] as const)("python3 version check handles %s on %s with exit %i", (output, stream, exit, expected) => {
    const python = join(bin, "python3");
    unlinkSync(python);
    writeFileSync(python, `#!/bin/sh
if [ "$*" = "--version" ]; then
  [ "$PWD" = / ] && [ "$PYTHONDONTWRITEBYTECODE" = 1 ] || exit 64
  printf '%s\\n' ${JSON.stringify(output)} ${stream === "stderr" ? ">&2" : ""}
  exit ${exit}
fi
printf '%s\\n' 'PASS: Radiant ${pin}; fixture gate'
`, { mode: 0o755 });
    const result = cli("--json");
    const item = check(report(result), "python3");
    expect(item.status).toBe(expected);
    expect(result.code).toBe(expected === "fail" ? 1 : 0);
    if (expected === "fail") expect(item.fix).toContain("Install Python 3.9 or newer");
    if (expected === "ok") expect(item.message).toContain(output);
    if (expected === "unknown") expect(item.message).not.toContain(output);
  });
});

// Protects: each doctor acceptance test documents its purpose and regression.
// Fails if an AC1-AC9 test has no preceding Protects/Fails if comment.
test("F5 doctor acceptance tests document their protected behavior", () => {
  const source = readFileSync(import.meta.path, "utf8");
  const covered = [...source.matchAll(/^  \/\/ Protects: .+\n  \/\/ Fails if .+(?:\n  \/\/ .+)*\n  test\("AC([1-9]) /gm)].map((match) => match[1]);
  expect(covered).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
});

// Protects: both command lists identify doctor consistently.
// Fails if AGENTS omits doctor or the README repeats the shared JSON flag.
test("F7 agent and README command lists include doctor consistently", () => {
  const root = join(import.meta.dir, "../..");
  const agentCommands = readFileSync(join(root, "AGENTS.md"), "utf8").split("\n").find((line) => line.startsWith("- `./src/cli.ts <command>`"));
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const commands = readme.split("## Commands\n")[1]?.split("```")[1]?.split("\n");
  expect(agentCommands).toContain("`doctor`");
  expect(commands?.filter((line) => line.startsWith("demerzel doctor"))).toEqual(["demerzel doctor"]);
});
