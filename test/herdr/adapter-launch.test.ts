import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { close, dispatch, resume } from "../../src/core/index.ts";
import { resolveProject } from "../../src/core/project.ts";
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
const input = (role = "radiant-dev") => ({ task: task({ id, harness: "agy", request: { role, pointers: [] } }), humanApproved: false });

// Protects G1-G8: data must reach disk before tab creation, even with inherited overrides.
test.each([false, true])("records guard preparation and pins tab environment, auto=%s", async (auto) => {
  const trace: string[] = [];
  const out = await dispatch(input(), { ...context(backend(auto)), trace: (s) => trace.push(s) });
  expect(out.code).toBe(0);
  const r = record(), d = r.preparation;
  expect(d).toMatchObject({ cli: "agy", autoApprove: auto, access: "write", mode: null, home: sb.env["HOME"] });
  expect(d["settingsFile"]).toBe(join(resolveProject(sb.repo, sb.env)!.dir, "logs", id, "agy-settings.json"));
  const observed = JSON.parse(readFileSync(join(sb.root, "observed"), "utf8"));
  expect(observed).toMatchObject({ hooks: true, state: true, settings: true, hooksSha256: d["hooksSha256"] });
  expect(observed.env).toEqual(["EXTRA=test", "LC_ALL=C", `PATH=/test/shim:${fake.env["PATH"]}`, "TECBOT_AGY_ALLOWLIST=", `TECBOT_AGY_AUTO_APPROVE=${auto ? 1 : 0}`, "TECBOT_AGY_GUARD_LOG=", "TECBOT_AGY_INBOX=", "TECBOT_AGY_SETTINGS="]);
  expect(trace.indexOf("wrote:preparation")).toBeLessThan(trace.indexOf("wrote:created:tab"));
  expect(r.created.map((c) => c.kind)).toEqual(["worktree", "tab", "pane", "agent"]);
  const settings = JSON.parse(readFileSync(d["settingsFile"] as string, "utf8"));
  expect(settings.trustedWorkspaces).toEqual([sb.repo, r.worktree]);
  expect(Object.keys(settings).some((k) => /^tecbot/i.test(k))).toBe(false);
  fake.setAgentStatus(r.agent_name, "done");
  expect((await close({ id, discardWorktree: true }, context())).code).toBe(0);
  expect(existsSync(r.worktree)).toBe(false);
});
// Protects M3: unknown direct callers get the restrictive mode.
test("an unknown role starts in plan mode", async () => {
  expect((await dispatch(input("unknown-role"), context())).code).toBe(0);
  expect(record().preparation["mode"]).toBe("plan");
  expect(fake.calls().find((c) => c[0] === "agent" && c[1] === "start")).toContain("--mode");
});
// Protects P1-P3: resume checks recorded data with empty adapter maps and no Radiant read.
test.each(["intact", "hooks missing", "hooks changed", "state missing", "state changed", "script missing", "hash missing"])("resume with %s guard", async (change) => {
  fake.script({ start: { agy: "not_ready" } });
  expect((await dispatch(input(), context())).code).toBe(1);
  const r = record(); fake.setAgentStatus(r.agent_name, "idle");
  const hooks = join(r.worktree, ".agents/hooks.json"), state = join(r.worktree, ".agents/tecbot-guard.json");
  if (change === "hooks missing") rmSync(hooks);
  if (change === "hooks changed") writeFileSync(hooks, "changed");
  if (change === "state missing") rmSync(state);
  if (change === "state changed") writeFileSync(state, "{}");
  if (change === "script missing") rmSync(join(guard, "agy-guard.py"));
  if (change === "hash missing") { delete r.preparation["hooksSha256"]; writeFileSync(join(resolveProject(sb.repo, sb.env)!.dir, "tasks", `${id}.json`), JSON.stringify(r)); }
  const be = new HerdrBackend(fake.env, { session: null }, { harnesses: new Map(), access: new Map() });
  const out = await resume(id, context(be));
  expect(out.code).toBe(change === "intact" ? 0 : 1);
  expect(record().lifecycle).toBe(change === "intact" ? "launched" : "launch-failed");
  expect(fake.calls().some((c) => c[0] === "agent" && c[1] === "prompt")).toBe(change === "intact");
});
// Protects G7: failures before guard verification must leave only the worktree.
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
// Protects the core callback: a duplicate key is a core launch error, never backend.
test("onPreparation rejects repeated keys as a core error", async () => {
  const be = backend();
  be.launch = async (plan, preparation, created, patch) => {
    patch!({ cli: "other" });
    return { kind: "failed", reason: "backend placeholder", ids: { workspace: plan.projectWorkspace.id, tab: null, pane: null } };
  };
  const out = await dispatch(input(), context(be));
  expect(out.envelope.tasks[0]?.launch_error).toBe("preparation key already recorded: cli");
  expect(out.envelope.tasks[0]?.backend_error).toBeNull();
  expect(record().preparation["cli"]).toBe("agy");
  expect(fake.calls().some((c) => c[0] === "tab")).toBe(false);
});
// Protects C1-C2: each invalid shape is diagnosed without echoing env values.
test.each([
  null, [], { other: {} }, { agy: null }, { agy: {} }, { agy: { guard_dir: "relative" } },
  { agy: { guard_dir: "/guard", unknown: true } }, { agy: { guard_dir: "/guard", auto_approve_allowlist: 1 } },
  { agy: { guard_dir: "/guard", trusted_workspaces: ["/same", "/same"] } },
  { agy: { guard_dir: "/guard", path_prepend: ["/bad:path"] } },
  ...["PATH", "TECBOT_AGY_AUTO_APPROVE", "lower"].map((key) => ({ agy: { guard_dir: "/guard", env: { [key]: "private-value" } } })),
  { agy: { guard_dir: "/guard", env: { OK: "private-value\n" } } },
].map((launch) => ({ launch })))("rejects invalid launch configuration %j", ({ launch }) => {
  const parsed = parseHerdrConfig({ launch });
  expect(parsed.ok).toBe(false);
  if (!parsed.ok) { expect(parsed.message).toContain("herdr.launch"); expect(parsed.message).not.toContain("private-value"); }
});
// Protects H3, E1-E3 and P2 independently of adapter names.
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
// Protects G0, E1-E3, M4 and PATH composition, without mutating process environments.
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
// Protects G2: direct backend callers must supply durable preparation reporting.
test("agy without onPreparation refuses before settings or herdr effects", async () => {
  const be = backend(), original = be.launch.bind(be);
  be.launch = (plan, preparation, created) => original(plan, preparation, created);
  expect((await dispatch(input(), context(be))).code).toBe(1);
  expect(record().created.map((c) => c.kind)).toEqual(["worktree"]);
  expect(fake.calls().some((c) => c[0] === "tab")).toBe(false);
  expect(existsSync(record().preparation["settingsFile"] as string)).toBe(false);
});
// Protects P2: legacy Claude records are detected by preparation rather than harness names.
test("legacy worktreeName invokes the Claude postcondition", async () => {
  const be = new HerdrBackend(fake.env, { session: null }, { harnesses: new Map(), access: new Map() }, { postconditionWaitMs: 0 });
  const check = { agentName: "legacy", harness: "unrelated", branch: "main", baseCommit: "missing", worktreePath: sb.repo, mainCheckout: sb.repo, preparation: { worktreeName: "legacy" } };
  await expect(be.verifyLaunch(check)).rejects.toThrow("herdr agent get");
  expect(fake.calls().some((c) => c[0] === "agent" && c[1] === "get")).toBe(true);
});
// Protects G2 readback: a failed tab creation still retains the installed hook digest.
test("a failed tab creation preserves hooksSha256 on disk", async () => {
  fake.script({ createAnswer: "empty-noop" });
  expect((await dispatch(input(), context())).code).toBe(1);
  const r = record();
  expect(r.preparation["hooksSha256"]).toMatch(/^[0-9a-f]{64}$/);
  expect(r.created.map((c) => c.kind)).toEqual(["worktree"]);
  expect(existsSync(join(r.worktree, ".agents/hooks.json"))).toBe(true);
});
