import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { close, dispatch, resume } from "../../src/core/index.ts";
import { resolveProject } from "../../src/core/project.ts";
import { Registry } from "../../src/core/registry.ts";
import type { TaskRecord } from "../../src/core/types.ts";
import { HerdrBackend } from "../../src/herdr/backend.ts";
import { parseHerdrConfig } from "../../src/herdr/config.ts";
import { sandbox, task, type Sandbox } from "../core/helpers/sandbox.ts";
import { installFakeHerdr, type FakeHerdr } from "./helpers/fake.ts";
import { launchFacts } from "./helpers/facts.ts";

let sb: Sandbox, fake: FakeHerdr, guard: string;
const id = "TC-0099.1";
beforeEach(() => {
  sb = sandbox();
  guard = join(sb.root, "guard"); mkdirSync(guard);
  writeFileSync(join(guard, "agy-guard.py"), "#!/bin/sh\nexit 0\n"); chmodSync(join(guard, "agy-guard.py"), 0o755);
  writeFileSync(join(guard, "hooks.json"), '{"hooks":{}}\n');
  fake = installFakeHerdr(sb.root, { ...sb.env, FAKE_HERDR_OBSERVE_LOG: join(sb.root, "observed"), FAKE_HERDR_RECORD: join(resolveProject(sb.repo, sb.env)!.dir, "tasks", `${id}.json`), TECBOT_AGY_AUTO_APPROVE: "1", TECBOT_AGY_ALLOWLIST: "/elsewhere" });
});
afterEach(() => sb.cleanup());
function backend(auto = false) { return new HerdrBackend(fake.env, { session: null, launch: { agy: { guard_dir: guard, auto_approve_allowlist: auto, trusted_workspaces: [sb.repo], path_prepend: ["/test/shim"], env: { LC_ALL: "C", EXTRA: "test" } } } }, launchFacts()); }
function context(be = backend()) { return { cwd: sb.repo, env: fake.env, backend: be }; }
function record(): TaskRecord { return JSON.parse(readFileSync(join(resolveProject(sb.repo, sb.env)!.dir, "tasks", `${id}.json`), "utf8")); }
const digest = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
const input = (role = "radiant-dev", harness = "agy") => ({ task: task({ id, harness, request: { role, pointers: [] } }), humanApproved: false });

// Protects G1-G8. Fails if preparation is absent or recorded after tab creation,
// if the two digests are split across callbacks, or if a later backend HOME
// or the fake server HOME replaces the recorded home.
test.each([false, true])("records guard preparation and pins tab environment, auto=%s", async (auto) => {
  const home = fake.env["HOME"];
  const laterBackendHome = join(sb.root, "later-backend-home");
  const serverHome = join(sb.root, "server-home");
  fake.env["FAKE_HERDR_SERVER_HOME"] = serverHome;
  const be = backend(auto);
  const prepare = be.prepare.bind(be);
  be.prepare = (plan) => {
    const preparation = prepare(plan);
    fake.env["HOME"] = laterBackendHome;
    return preparation;
  };
  const patches: Record<string, unknown>[] = [];
  const launch = be.launch.bind(be);
  be.launch = (plan, preparation, created, patch) => launch(plan, preparation, created, (data) => {
    patches.push({ ...data });
    patch!(data);
  });
  const trace: string[] = [];
  const out = await dispatch(input(), { ...context(be), trace: (s) => trace.push(s) });
  expect(out.code).toBe(0);
  const r = record(), d = r.preparation;
  expect(d).toMatchObject({ cli: "agy", autoApprove: auto, access: "write", mode: null, home });
  expect(d["settingsFile"]).toBe(join(resolveProject(sb.repo, sb.env)!.dir, "logs", id, "agy-settings.json"));
  const hooksSha256 = digest(join(r.worktree, ".agents/hooks.json"));
  const settingsSha256 = digest(d["settingsFile"] as string);
  expect(d).toMatchObject({ hooksSha256, settingsSha256 });
  expect(patches).toEqual([{ hooksSha256, settingsSha256 }]);
  const observed = JSON.parse(readFileSync(join(sb.root, "observed"), "utf8"));
  expect(observed).toMatchObject({ hooks: true, state: true, settings: true, hooksSha256, settingsSha256 });
  expect(observed.clientHome).toBe(laterBackendHome);
  expect(observed.serverHome).toBe(serverHome);
  expect(observed.tabHome).toBe(home);
  const tabEnv = ["EXTRA=test", `HOME=${home}`, "LC_ALL=C", `PATH=/test/shim:${fake.env["PATH"]}`, "TECBOT_AGY_ALLOWLIST=", `TECBOT_AGY_AUTO_APPROVE=${auto ? 1 : 0}`, "TECBOT_AGY_GUARD_LOG=", "TECBOT_AGY_INBOX=", "TECBOT_AGY_SETTINGS="];
  expect(d["tabEnv"]).toEqual(tabEnv);
  expect(observed.env).toEqual(tabEnv);
  const preparationWritten = trace.indexOf("wrote:preparation");
  const tabRecorded = trace.indexOf("wrote:created:tab");
  expect(preparationWritten).toBeGreaterThanOrEqual(0);
  expect(tabRecorded).toBeGreaterThanOrEqual(0);
  expect(preparationWritten).toBeLessThan(tabRecorded);
  expect(r.created.map((c) => c.kind)).toEqual(["worktree", "tab", "pane", "agent"]);
  const settings = JSON.parse(readFileSync(d["settingsFile"] as string, "utf8"));
  expect(settings.trustedWorkspaces).toEqual([sb.repo, r.worktree]);
  expect(settings.permissions.deny).toContain(`write_file(${home}/.ssh)`);
  expect(Object.keys(settings).some((k) => /^tecbot/i.test(k))).toBe(false);
  fake.setAgentStatus(r.agent_name, "done");
  expect((await close({ id, discardWorktree: true }, context())).code).toBe(0);
  expect(existsSync(r.worktree)).toBe(false);
});
// Protects M3. Fails if an unknown role starts without plan mode.
test("an unknown role starts in plan mode", async () => {
  expect((await dispatch(input("unknown-role"), context())).code).toBe(0);
  expect(record().preparation["mode"]).toBe("plan");
  expect(fake.calls().find((c) => c[0] === "agent" && c[1] === "start")).toContain("--mode");
});
// Protects P1-P3. Fails if resume needs live adapter facts, sends with a broken
// guard, or reports a failure without naming the affected file or field.
test.each([
  "intact", "hooks missing", "hooks changed", "state missing", "state changed",
  "settings missing", "settings changed", "script missing", "hooksSha256 missing", "settingsSha256 missing",
])("resume with %s guard", async (change) => {
  fake.script({ start: { agy: "not_ready" } });
  expect((await dispatch(input(), context())).code).toBe(1);
  const r = record(); fake.setAgentStatus(r.agent_name, "idle");
  const hooks = join(r.worktree, ".agents/hooks.json"), state = join(r.worktree, ".agents/tecbot-guard.json");
  const files = new Map([
    ["hooks", hooks], ["state", state], ["settings", r.preparation["settingsFile"] as string],
    ["script", join(guard, "agy-guard.py")],
  ]);
  const [target = "", action] = change.split(" ");
  const file = files.get(target);
  if (file !== undefined) {
    if (action === "missing") rmSync(file);
    else if (target === "settings") {
      const settings = JSON.parse(readFileSync(file, "utf8"));
      settings.permissions.deny = [];
      writeFileSync(file, JSON.stringify(settings));
    } else writeFileSync(file, "[]");
  }
  if (target === "hooksSha256" || target === "settingsSha256") {
    delete r.preparation[target];
    writeFileSync(join(resolveProject(sb.repo, sb.env)!.dir, "tasks", `${id}.json`), JSON.stringify(r));
  }
  const be = new HerdrBackend(fake.env, { session: null }, { harnesses: new Map(), access: new Map() });
  const out = await resume(id, context(be));
  expect(out.code).toBe(change === "intact" ? 0 : 1);
  if (change === "intact") expect(out.envelope.tasks[0]?.backend_error).toBeNull();
  else expect(out.envelope.tasks[0]?.backend_error).toContain(file ?? target);
  expect(record().lifecycle).toBe(change === "intact" ? "launched" : "launch-failed");
  expect(fake.calls().some((c) => c[0] === "agent" && c[1] === "prompt")).toBe(change === "intact");
});
// Protects G7. Fails if a settings, install or check failure creates a herdr
// resource or omits the failed step from the diagnostic.
test.each(["settings", "install", "check"])("%s failure has no herdr effect", async (step) => {
  const be = backend();
  if (step === "settings") {
    const prepare = be.prepare.bind(be);
    be.prepare = (plan) => { const p = prepare(plan); p.data["home"] = ""; return p; };
  }
  if (step === "install") rmSync(join(guard, "agy-guard.py"));
  const trace = (event: string) => { if (step === "check" && event === "wrote:preparation") rmSync(join(record().worktree, ".agents/hooks.json")); };
  const out = await dispatch(input(), { ...context(be), trace });
  expect(out.code).toBe(1);
  expect(out.envelope.tasks[0]?.backend_error).toContain(step === "settings" ? "settings" : step === "install" ? "guard-source" : "check");
  expect(record().created.map((c) => c.kind)).toEqual(["worktree"]);
  expect(fake.calls().some((c) => c[0] === "tab" || (c[0] === "agent" && c[1] === "start"))).toBe(false);
});
// Protects G3. Fails if launch accepts changed settings after recording the digest.
test("launch refuses a settings digest mismatch before tab creation", async () => {
  let settingsFile: string | undefined;
  const out = await dispatch(input(), {
    ...context(),
    trace: (event) => {
      if (event !== "wrote:preparation") return;
      settingsFile = record().preparation["settingsFile"] as string;
      writeFileSync(settingsFile, readFileSync(settingsFile, "utf8") + "\n");
    },
  });
  expect(settingsFile).toBeDefined();
  expect(out.code).toBe(1);
  expect(out.envelope.tasks[0]?.backend_error).toContain(`${settingsFile}: settings SHA-256 changed`);
  expect(record().lifecycle).toBe("launch-failed");
  expect(fake.calls().some((c) => c[0] === "tab" && c[1] === "create")).toBe(false);
});
// Protects output 4. Fails if a duplicate patch allows tab creation, is blamed
// on the backend, or later writes to the backend's copy change the record.
test("onPreparation stops the backend on a repeated key and keeps the first value", async () => {
  const be = backend();
  const prepare = be.prepare.bind(be);
  const firstHash = "a".repeat(64);
  be.prepare = (plan) => {
    const preparation = prepare(plan);
    preparation.data["hooksSha256"] = firstHash;
    return preparation;
  };
  const launch = be.launch.bind(be);
  be.launch = async (plan, preparation, created, patch) => {
    try {
      return await launch(plan, preparation, created, (data) => patch!({ extra: "refused", ...data }));
    } finally {
      preparation.data["hooksSha256"] = "backend-local value";
      (preparation.data["tabEnv"] as string[]).push("BACKEND_LOCAL=1");
    }
  };
  const writes = spyOn(Registry.prototype, "write");
  try {
    const out = await dispatch(input(), context(be));
    expect(fake.calls().some((c) => c[0] === "tab" && c[1] === "create")).toBe(false);
    expect(out.code).toBe(1);
    expect(out.envelope.tasks[0]?.launch_error).toBe("preparation key already recorded: hooksSha256");
    expect(out.envelope.tasks[0]?.backend_error).toBeNull();
    const memory = writes.mock.lastCall?.[0].preparation;
    const disk = record().preparation;
    for (const preparation of [memory, disk]) {
      expect(preparation?.["hooksSha256"]).toBe(firstHash);
      expect(preparation?.["extra"]).toBeUndefined();
      expect(preparation?.["tabEnv"]).not.toContain("BACKEND_LOCAL=1");
    }
  } finally {
    writes.mockRestore();
  }
});
// Protects C1-C2. Fails if invalid input is accepted, an offending key is
// omitted or quoted incorrectly, or the diagnostic echoes an env value.
const quotedKey = 'bad"key\n';
test.each([
  [null, "herdr.launch"], [[], "herdr.launch"], [{ other: {} }, '"other"'],
  [{ [quotedKey]: {} }, JSON.stringify(quotedKey)],
  [{ agy: null }, "agy"], [{ agy: {} }, "agy.guard_dir"],
  [{ agy: { guard_dir: "relative" } }, "agy.guard_dir"],
  [{ agy: { guard_dir: "/guard\n" } }, "agy.guard_dir"],
  [{ agy: { guard_dir: "/guard", [quotedKey]: true } }, `agy ${JSON.stringify(quotedKey)}`],
  [{ agy: { guard_dir: "/guard", auto_approve_allowlist: 1 } }, "agy.auto_approve_allowlist"],
  [{ agy: { guard_dir: "/guard", trusted_workspaces: ["/same", "/same"] } }, "agy.trusted_workspaces"],
  [{ agy: { guard_dir: "/guard", path_prepend: ["/bad:path"] } }, "agy.path_prepend[0]"],
  ...["trusted_workspaces", "path_prepend"].flatMap((key) => [
    [{ agy: { guard_dir: "/guard", [key]: "/path" } }, `agy.${key}`],
    [{ agy: { guard_dir: "/guard", [key]: ["relative"] } }, `agy.${key}[0]`],
  ]),
  ...["HOME", "PATH", "TECBOT_AGY_AUTO_APPROVE", "TECBOT_AGY_SETTINGS", "TECBOT_AGY_ALLOWLIST",
    "TECBOT_AGY_INBOX", "TECBOT_AGY_GUARD_LOG", "lower", quotedKey].map((key) =>
    [{ agy: { guard_dir: "/guard", env: { [key]: "private-value" } } }, `agy.env ${JSON.stringify(key)}`]),
  [{ agy: { guard_dir: "/guard", env: { OK: "private-value\n" } } }, 'agy.env "OK"'],
] as [unknown, string][])("rejects invalid launch configuration %j", (launch, diagnostic) => {
  const parsed = parseHerdrConfig({ launch });
  expect(parsed.ok).toBe(false);
  if (!parsed.ok) {
    expect(parsed.message).toContain("herdr.launch");
    expect(parsed.message).toContain(`${diagnostic}${diagnostic === "herdr.launch" ? "" : ":"}`);
    expect(parsed.message).not.toContain("private-value");
  }
});
// Protects C1-C2. Fails if launch diagnostics insert a space before the
// separator or claim that trusted workspaces forbid a path separator colon.
test.each([
  [null, "herdr.launch: must be an object"],
  [{ agy: { guard_dir: "/guard", trusted_workspaces: ["relative"] } },
    "herdr.launch agy.trusted_workspaces[0]: must be an absolute path without control characters"],
  [{ agy: { guard_dir: "/guard", path_prepend: ["/bad:path"] } },
    "herdr.launch agy.path_prepend[0]: must be an absolute path without control characters or a path separator colon"],
] as [unknown, string][])("describes the rule for invalid launch configuration %j", (launch, message) => {
  expect(parseHerdrConfig({ launch })).toEqual({ ok: false, message });
});
// Protects G10 and M4. Fails if a read role adds mode to a Claude or Codex
// launch when the backend constructs the final herdr argv.
test.each([["claude-code", "claude"], ["codex", "codex"]])("%s launches a read role without mode", async (harness, cli) => {
  const facts = launchFacts();
  const role = "radiant-grill";
  expect(facts.access.get(role)).toBe("read");
  const be = new HerdrBackend(fake.env, { session: null }, facts);
  const out = await dispatch(input(role, harness), context(be));
  expect(out.code).toBe(0);
  const start = fake.calls().find((c) => c[0] === "agent" && c[1] === "start") ?? [];
  const separator = start.indexOf("--");
  const kind = start.indexOf("--kind");
  expect(separator).toBeGreaterThanOrEqual(0);
  expect(kind).toBeGreaterThanOrEqual(0);
  expect(start[kind + 1]).toBe(cli);
  expect(start.slice(separator + 1)).not.toContain("--mode");
});
// Protects H3, E1-E3 and P2. Fails if support uses adapter names, treats
// inherited entries as supported, or runs a Claude check for unrelated data.
test("facts decide support, effort and legacy postconditions", async () => {
  const facts = launchFacts();
  facts.harnesses.set("synthetic", { cli: "agy", efforts: ["custom"] });
  const be = new HerdrBackend(fake.env, { session: null, launch: { agy: { guard_dir: guard } } }, facts);
  expect(be.harnessSupport("synthetic")).toEqual({ ok: true });
  for (const name of ["constructor", "__proto__", "toString"]) expect(be.harnessSupport(name).ok).toBe(false);
  expect(new HerdrBackend(fake.env, { session: null }, facts).harnessSupport("agy")).toEqual({ ok: false, reason: "agy uses cli agy, which needs herdr.launch.agy in the Demerzel configuration" });
  const check = { agentName: "unused", harness: "claude-code", branch: "main", baseCommit: "unused", worktreePath: sb.repo, mainCheckout: sb.repo, preparation: {} };
  expect(await be.verifyLaunch(check)).toEqual({ ok: true });
  expect(fake.calls()).toEqual([]);
});
// Protects G0, E1-E3 and M4. Fails if preparation applies an unsupported effort,
// includes agy data for other CLIs, or adds a trailing separator to an empty PATH.
test("preparation follows adapter efforts and keeps cli-specific launch data", async () => {
  const facts = launchFacts();
  const captured: import("../../src/core/backend.ts").LaunchPlan[] = [];
  const be = backend(), prepare = be.prepare.bind(be);
  be.prepare = (plan) => { captured.push(plan); return prepare(plan); };
  expect((await dispatch(input(), context(be))).code).toBe(0);
  const plan = captured[0]!;
  for (const [harness, fact] of facts.harnesses) {
    const b = new HerdrBackend({ ...fake.env, PATH: "" }, { session: null, launch: { agy: { guard_dir: guard, path_prepend: ["/shim"], env: { LANG: "C" } } } }, facts);
    const p = b.prepare({ ...plan, harness, role: "radiant-grill", effort: null });
    expect(p.data["cli"]).toBe(fact.cli);
    if (fact.cli === "agy") expect(p.data["tabEnv"]).toContain("PATH=/shim");
    else { expect(p.data["mode"]).toBeUndefined(); expect(p.data["tabEnv"]).toBeUndefined(); }
    for (const effort of fact.efforts) expect(b.prepare({ ...plan, harness, effort }).effort.applied).toBe(fact.cli === "agy" ? null : effort);
    expect(b.prepare({ ...plan, harness, effort: "unknown-level" }).effort).toEqual({ applied: null, omittedReason: `effort unknown-level is not in the adapter efforts of ${harness} (${fact.efforts.join(", ") || "none"})` });
  }
  facts.harnesses.set("future-agy", { cli: "agy", efforts: ["custom"] });
  const future = new HerdrBackend(fake.env, { session: null, launch: { agy: { guard_dir: guard } } }, facts);
  expect(future.prepare({ ...plan, harness: "future-agy", effort: "custom" }).effort).toEqual({ applied: null, omittedReason: "cli agy takes no effort flag" });
});
// Protects G2. Fails if agy creates files or a tab without a preparation callback.
test("agy without onPreparation refuses before settings or herdr effects", async () => {
  const be = backend(), original = be.launch.bind(be);
  be.launch = (plan, preparation, created) => original(plan, preparation, created);
  expect((await dispatch(input(), context(be))).code).toBe(1);
  expect(record().created.map((c) => c.kind)).toEqual(["worktree"]);
  expect(fake.calls().some((c) => c[0] === "tab")).toBe(false);
  expect(existsSync(record().preparation["settingsFile"] as string)).toBe(false);
});
// Protects P2. Fails if a legacy worktreeName no longer triggers the Claude check.
test("legacy worktreeName invokes the Claude postcondition", async () => {
  const be = new HerdrBackend(fake.env, { session: null }, { harnesses: new Map(), access: new Map() }, { postconditionWaitMs: 0 });
  const check = { agentName: "legacy", harness: "unrelated", branch: "main", baseCommit: "missing", worktreePath: sb.repo, mainCheckout: sb.repo, preparation: { worktreeName: "legacy" } };
  await expect(be.verifyLaunch(check)).rejects.toThrow("herdr agent get");
  expect(fake.calls().some((c) => c[0] === "agent" && c[1] === "get")).toBe(true);
});
// Protects G2. Fails if a tab creation failure loses either digest or records a tab.
test("a failed tab creation preserves both guard digests on disk", async () => {
  fake.script({ createAnswer: "empty-noop" });
  expect((await dispatch(input(), context())).code).toBe(1);
  const r = record();
  expect(fake.calls().some((c) => c[0] === "tab" && c[1] === "create")).toBe(true);
  expect(r.preparation).toMatchObject({
    hooksSha256: digest(join(r.worktree, ".agents/hooks.json")),
    settingsSha256: digest(r.preparation["settingsFile"] as string),
  });
  expect(r.created.map((c) => c.kind)).toEqual(["worktree"]);
});
