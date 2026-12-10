import { launchFacts } from "./helpers/facts.ts";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { close, dispatch, status } from "../../src/core/index.ts";
import { BackendError, type LaunchPlan } from "../../src/core/backend.ts";
import type { Created } from "../../src/core/types.ts";
import { git } from "../../src/core/git.ts";
import { resolveProject } from "../../src/core/project.ts";
import { HerdrBackend, hookSettings, redact, shQuote, versionAtLeast } from "../../src/herdr/backend.ts";
import { parseHerdrConfig } from "../../src/herdr/config.ts";
import { prepareFixture } from "../core/helpers/prepare-fixture.ts";
import { sandbox, task, type Sandbox } from "../core/helpers/sandbox.ts";
import { installFakeHerdr, type FakeHerdr } from "./helpers/fake.ts";

let sb: Sandbox;
let fake: FakeHerdr;
beforeEach(() => {
  sb = sandbox();
  fake = installFakeHerdr(sb.root, sb.env);
});
afterEach(() => sb.cleanup());

const herdr = (session: string | null = "dz-test", options = {}) => new HerdrBackend(fake.env, { session }, launchFacts(), { postconditionWaitMs: 200, ...options });
const ctx = (backend: HerdrBackend) => ({ cwd: sb.repo, env: fake.env, backend, lockIntervalMs: 10, waitIntervalMs: 5 });

function plan(overrides: Partial<LaunchPlan> = {}): LaunchPlan {
  const base = git(sb.repo, ["rev-parse", "main"], sb.env).stdout;
  return {
    projectWorkspace: { id: "w1", label: "project", source: "directory" },
    taskId: "TC-0099.1",
    agentName: "dz-0123456789abcdef",
    label: "TC-0099.1 dz-0123456789abcdef",
    harness: "codex",
    model: "gpt-6.1-sol",
    effort: "medium",
    branch: "radiant/TC-0099.1",
    baseCommit: base,
    worktreePath: join(sb.root, "wt", "TC-0099.1"),
    mainCheckout: sb.repo,
    role: "radiant-dev",
    logDir: join(sb.root, "logs"),
    ...overrides,
  };
}

// Since Spec 0.15 the core creates the branch and the worktree before the
// backend launches, so each direct launch gets them first, as dispatch does.
// A path with a line break is left out: the backend must refuse it first.
async function launch(backend: HerdrBackend, p: LaunchPlan) {
  if (!/[\n\r]/.test(p.worktreePath) && !existsSync(p.worktreePath)) {
    const added = git(p.mainCheckout, ["worktree", "add", "-q", "-b", p.branch, p.worktreePath, p.baseCommit], sb.env);
    if (added.code !== 0) throw new Error(`git worktree add: ${added.stderr}`);
  }
  const created: Created[] = [];
  const outcome = await backend.launch(p, backend.prepare(p), (r) => created.push(r));
  return { outcome, created, kinds: created.map((c) => c.kind) };
}

const PERMISSION = /dangerously|permission-mode|bypass|--yolo|full-auto|danger-full-access|ask-for-approval|trust-repository|--sandbox/;

describe("configuration and session (H1)", () => {
  // Protects: Spec 2.4. Fails if a bad session name or unknown key passes.
  test("the herdr block", () => {
    expect(parseHerdrConfig(null)).toEqual({ ok: true, config: { session: null } });
    expect(parseHerdrConfig({ session: "lab" })).toEqual({ ok: true, config: { session: "lab" } });
    expect(parseHerdrConfig({ session: "-bad" }).ok).toBe(false);
    expect(parseHerdrConfig({ session: "lab", other: 1 }).ok).toBe(false);
  });

  // Protects: every herdr call carries --session when configured, and none
  // does when it is not. Fails if any call drops or adds it.
  test("--session on every call", async () => {
    const be = herdr("dz-test");
    await be.probe();
    await be.snapshot();
    await launch(be, plan());
    await be.send("dz-0123456789abcdef", "pedido");
    await be.closeTab("w1:t1");
    const calls = fake.calls();
    expect(calls.length).toBeGreaterThan(5);
    for (const call of calls) expect(call.slice(0, 2)).toEqual(["--session", "dz-test"]);

    const plain = installFakeHerdr(join(sb.root, "plain"), sb.env);
    await new HerdrBackend(plain.env, { session: null }, launchFacts()).probe();
    for (const call of plain.calls()) expect(call).not.toContain("--session");
  });
});

describe("probe (H2)", () => {
  // Protects: a usable herdr, a stopped one, an old one and a missing one
  // all end as a Probe, never as a loose exception. Fails if any throws.
  test("running, stopped, old and missing", async () => {
    expect(await herdr().probe()).toMatchObject({ running: true, compatible: true, versionOk: true, version: "0.9.0", detail: null });
    fake.script({ version: "0.8.9" });
    expect(await herdr().probe()).toMatchObject({ running: true, versionOk: false });
    fake.script({ running: false });
    const stopped = await herdr().probe();
    expect(stopped.running).toBe(false);
    expect(stopped.detail).toContain("herdr server is stopped");
    const empty = join(sb.root, "empty-bin");
    mkdirSync(empty);
    const missing = await new HerdrBackend({ ...fake.env, PATH: empty }, { session: null }, launchFacts()).probe();
    expect(missing.running).toBe(false);
    expect(missing.detail).toContain("herdr");
  });

  // Protects: finding V2 of the fifth verification, a status run that exits
  // non-zero is a backend that is not usable, even when it prints a usable
  // answer. Fails if the probe reads the answer and ignores the exit code.
  test("a status run that exits non-zero", async () => {
    fake.script({ statusExit: 1 });
    const probe = await herdr().probe();
    expect(probe.running).toBe(false);
    expect(probe.detail).toContain("herdr status --json exited with 1");
  });

  // Protects: V2 end to end, dispatch and close refuse with
  // backend-unavailable and no effect. Fails if a non-zero status lets
  // either one create, close or write.
  test("dispatch and close refuse a status run that exits non-zero", async () => {
    const first = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(first.code).toBe(0);
    fake.setAgentStatus(first.envelope.tasks[0]?.agent_name ?? "", "idle");
    fake.script({ statusExit: 1 });
    const before = sb.tasksSnapshot();
    const workspaces = fake.state().workspaces.length;

    const second = await dispatch({ task: task({ id: "TC-0099.2" }), humanApproved: false }, ctx(herdr(null)));
    expect(second.code).toBe(2);
    expect(second.envelope.refusal?.code).toBe("backend-unavailable");
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("backend-unavailable");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(workspaces);
  });

  // Protects: finding R3 of the seventh verification, a status answer that
  // is not JSON is a backend that is not usable. Fails if the probe reads it
  // as running.
  test("a status answer that is not JSON", async () => {
    fake.script({ statusAnswer: "garbage" });
    const probe = await herdr().probe();
    expect(probe.running).toBe(false);
    expect(probe.detail).toContain("did not return JSON");
  });

  test("version comparison", () => {
    expect(versionAtLeast("0.9.0", "0.9.0")).toBe(true);
    expect(versionAtLeast("0.10.1", "0.9.0")).toBe(true);
    expect(versionAtLeast("1.0.0-rc1", "0.9.0")).toBe(true);
    expect(versionAtLeast("0.9.1+build.7", "0.9.0")).toBe(true);
    expect(versionAtLeast("1.0.0-rc.1+exp.sha.5114f85", "0.9.0")).toBe(true);
    expect(versionAtLeast("0.8.12", "0.9.0")).toBe(false);
  });

  // Protects: finding M2 of the twelfth verification, only a whole version
  // reaches the minimum, and a prerelease of the minimum does not. Fails if
  // a partly parsed version passes, or dispatch creates anything with it.
  test("malformed and prerelease versions", async () => {
    // The last three break semver 2.0.0: empty identifiers, and a numeric
    // prerelease identifier with a leading zero.
    for (const version of ["1.nope.0", "0.9junk.0", "0.9", "v0.9.0", "0.9.0-rc1", "", "0.9.1-..", "1.0.0+..", "1.0.0-01"]) {
      expect(versionAtLeast(version, "0.9.0"), version).toBe(false);
    }
    fake.script({ version: "0.9junk.0" });
    const probe = await herdr().probe();
    expect(probe.versionOk).toBe(false);
    expect(probe.detail).toContain("0.9junk.0");
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(2);
    expect(d.envelope.refusal?.code).toBe("backend-version");
    expect(sb.tasksSnapshot()).toEqual({});
    expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
  });
});

describe("snapshot (H3)", () => {
  // Protects: S1 maps named agents and their tabs, preserving unknown status.
  // Fails if tab identity, the selected pane or a named agent is lost.
  test("mapping", async () => {
    const be = herdr();
    await launch(be, plan());
    fake.script({ extraAgents: [{ agent_status: "idle", pane_id: "w9:p1" }, { name: "dz-weird", agent_status: "thinking", pane_id: "w9:p2" }] });
    const snap = await be.snapshot();
    expect(snap.agents).toEqual([
      { name: "dz-0123456789abcdef", status: "idle", pane: "w1:p1", tab: "w1:t1" },
      { name: "dz-weird", status: "unknown", pane: "w9:p2", tab: null },
    ]);
    expect(snap.tabs).toContainEqual({ id: "w1:t1", workspace: "w1", label: "TC-0099.1 dz-0123456789abcdef", pane: "w1:p1" });
  });

  // Protects: an answer that is not a snapshot is a BackendError with the
  // command. Fails if it becomes an empty snapshot.
  test("garbage and missing lists", async () => {
    fake.script({ snapshot: "garbage" });
    await expect(herdr().snapshot()).rejects.toBeInstanceOf(BackendError);
    fake.script({ snapshot: "no-lists" });
    await expect(herdr().snapshot()).rejects.toThrow("herdr api snapshot");
  });

  // Protects: S1 maps each tab to its own pane despite snapshot ordering.
  // Fails if another tab listed first supplies this task's pane.
  test("each tab keeps its own pane regardless of tab order", async () => {
    fake.script({ start: { codex: "error", claude: "error" } });
    await launch(herdr(), plan());
    fake.script({ snapshot: "extra-tab-first" });
    const snap = await herdr().snapshot();
    expect(snap.tabs).toContainEqual({ id: "w1:t1", workspace: "w1", label: "TC-0099.1 dz-0123456789abcdef", pane: "w1:p1" });
  });

  // Protects: S1 selects the Demerzel agent's pane within its own tab.
  // Fails if a split pane listed first makes the task's agent look lost.
  test("the agent's pane wins over a split pane listed first", async () => {
    await launch(herdr(), plan());
    fake.script({ snapshot: "extra-pane-first" });
    const snap = await herdr().snapshot();
    expect(snap.tabs).toContainEqual({ id: "w1:t1", workspace: "w1", label: "TC-0099.1 dz-0123456789abcdef", pane: "w1:p1" });
  });

  // Protects: S1/X5 keep a working agent visible despite a split pane order.
  // Fails if close treats that agent as lost and closes its tab.
  test("close refuses a working agent beside a split pane", async () => {
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(0);
    fake.script({ snapshot: "extra-pane-first" });
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("task-working");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(1);
  });

  // Protects: S1 selects a task's agent pane within its tab after a workspace rename.
  // Fails if workspace labels or split-pane order change the selected pane.
  test("a renamed workspace keeps its agent's pane", async () => {
    await launch(herdr(), plan());
    fake.script({ snapshot: "renamed-split" });
    const snap = await herdr().snapshot();
    expect(snap.tabs).toContainEqual({ id: "w1:t1", workspace: "w1", label: "TC-0099.1 dz-0123456789abcdef", pane: "w1:p1" });
  });

  // Protects: R1 end to end. Fails if close exits 0 and closes a working
  // agent whose workspace was renamed and split.
  test("close refuses a working agent in a renamed and split workspace", async () => {
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(0);
    fake.script({ snapshot: "renamed-split" });
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("task-working");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(1);
  });

  // Protects: S1/S5 keep each tab's agent visible after a workspace rename.
  // Fails if a human agent in another tab hides the working Demerzel agent.
  test("a renamed workspace with another agent in a lower tab", async () => {
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(0);
    fake.script({ snapshot: "renamed-lower-tab", extraAgents: [{ name: "outro-dono", agent_status: "idle", pane_id: "w1:p0" }] });
    expect((await herdr().snapshot()).tabs.find((t) => t.id === "w1:t1")?.pane).toBe("w1:p1");
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("task-working");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(1);
  });

  // Protects: S2 refuses two Demerzel agents in different panes of one tab.
  // Fails if one is hidden, or a human agent alone makes that tab invalid.
  test("two Demerzel agents in different panes of one tab", async () => {
    await launch(herdr(), plan());
    fake.script({ snapshot: "extra-pane-first", extraAgents: [{ name: "dz-ffffffffffffffff", agent_status: "idle", pane_id: "w1:p2" }] });
    const error = await herdr().snapshot().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BackendError);
    expect(String((error as Error).message)).toContain("herdr api snapshot");
    fake.script({ extraAgents: [{ name: "outro-dono", agent_status: "working", pane_id: "w1:p2" }] });
    expect((await herdr().snapshot()).tabs.find((t) => t.id === "w1:t1")?.pane).toBe("w1:p1");
  });

  // Protects: finding J1 of the ninth verification, a snapshot whose
  // relations are missing, repeated or contradictory is broken, never a
  // smaller snapshot. Fails if any of them maps to a workspace or an agent.
  test("a snapshot with missing, repeated or contradictory relations", async () => {
    await launch(herdr(), plan());
    expect((await herdr().snapshot()).tabs.find((t) => t.id === "w1:t1")?.pane).toBe("w1:p1");
    const relations = ["pane-without-workspace", "pane-without-tab", "tab-without-id", "tab-of-missing-workspace", "pane-in-other-workspace", "duplicate-pane", "duplicate-tab", "duplicate-workspace", "duplicate-agent", "agent-tab-mismatch", "agent-workspace-mismatch", "workspace-without-label", "tab-without-number"] as const;
    for (const relation of relations) {
      fake.script({ relation });
      const error = await herdr().snapshot().catch((e: unknown) => e);
      expect(error, relation).toBeInstanceOf(BackendError);
      expect(String((error as Error).message), relation).toContain("herdr api snapshot");
    }
    // The same faults on a split pane with no agent, listed first, which
    // only the pane checks can catch.
    for (const relation of ["pane-without-workspace", "pane-without-tab", "pane-in-other-workspace", "duplicate-pane"] as const) {
      fake.script({ snapshot: "extra-pane-first", relation });
      const error = await herdr().snapshot().catch((e: unknown) => e);
      expect(error, `${relation} on a split pane`).toBeInstanceOf(BackendError);
    }
  });

  // A duplicate entity must name its kind and identifier in English.
  // In particular, tab and agent names must reach the shared message.
  test.each([
    ["duplicate-workspace", "duplicate workspace w1"],
    ["duplicate-tab", "duplicate tab w1:t0"],
    ["duplicate-pane", "duplicate pane w1:p0"],
    ["duplicate-agent", "duplicate agent dz-0123456789abcdef"],
  ] as const)("%s reports its entity in English", async (relation, detail) => {
    await launch(herdr(), plan());
    fake.script({ relation });
    await expect(herdr().snapshot()).rejects.toMatchObject({ command: "herdr api snapshot", detail });
  });

  // Protects: S4 refuses broken pane relations or contradictory agent entries.
  // Fails if close accepts the reduced snapshot and closes a working agent's tab.
  for (const relation of ["pane-without-workspace", "duplicate-agent"] as const) {
    test(`close refuses a working agent behind a broken snapshot, ${relation}`, async () => {
      const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
      expect(d.code).toBe(0);
      fake.script({ relation });
      const before = sb.tasksSnapshot();
      const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
      expect(c.code).toBe(2);
      expect(c.envelope.refusal?.code).toBe("backend-unavailable");
      expect(sb.tasksSnapshot()).toEqual(before);
      expect(fake.state().workspaces).toHaveLength(1);
    });
  }

  // Protects: finding V1 of the fifth verification, a named agent without
  // its pane or state, or a workspace without its ID, is a broken snapshot,
  // not an absent agent or workspace. Fails if the entry is dropped or
  // filled in.
  test("a named agent or a workspace missing a required field", async () => {
    await launch(herdr(), plan());
    for (const mode of ["agent-without-pane", "agent-without-status", "workspace-without-id"] as const) {
      fake.script({ snapshot: mode });
      const error = await herdr().snapshot().catch((e: unknown) => e);
      expect(error, mode).toBeInstanceOf(BackendError);
      expect(String((error as Error).message), mode).toContain("herdr api snapshot");
    }
  });

  // Protects: S4 never treats a named agent with a missing pane field as lost.
  // Fails if close accepts that broken snapshot and closes its working tab.
  test("close refuses when the working agent comes without its pane", async () => {
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(0);
    expect(fake.state().agents[0]?.status).toBe("working");
    fake.script({ snapshot: "agent-without-pane" });
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("backend-unavailable");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(1);
    expect(fake.state().agents).toHaveLength(1);
  });
});

describe("prepare (H4)", () => {
  // Protects: Spec 2.5, revision 0.9: only checked effort levels pass. Fails
  // if an unchecked level reaches the CLI or a checked one is dropped.
  // Protects: every checked level of both harnesses reaches the CLI with its
  // flag (finding Q4). Fails if a checked level is dropped from the table.
  test.each([
    ...["low", "medium", "high", "xhigh", "max"].map((e) => ["claude-code", e, ["--effort", e]] as const),
    ...["low", "medium", "high", "xhigh", "max"].map((e) => ["codex", e, ["-c", `model_reasoning_effort=${e}`]] as const),
  ])("%s %s is applied", async (harness, effort, flags) => {
    const be = herdr();
    const p = plan({ harness, effort, agentName: "dz-h000000000000001", branch: `radiant/e-${harness}-${effort}`, worktreePath: join(sb.root, "wt", `e-${harness}-${effort}`) });
    expect(be.prepare(p).effort).toEqual({ applied: effort, omittedReason: null });
    await launch(be, p);
    const start = fake.calls().find((c) => c[2] === "agent" && c[3] === "start") ?? [];
    expect(start.slice(-flags.length)).toEqual([...flags]);
  });

  // Protects: names inherited by every object are not harnesses (finding
  // Q3). Fails if constructor, toString or __proto__ pass as supported.
  test.each(["constructor", "toString", "__proto__"])("%s is not a harness", (name) => {
    const be = herdr();
    expect(be.harnessSupport(name).ok).toBe(false);
    expect(be.prepare(plan({ harness: name, effort: "low" })).effort.applied).toBeNull();
  });

  test("effort levels", () => {
    const be = herdr();
    expect(be.prepare(plan({ effort: "xhigh" })).effort).toEqual({ applied: "xhigh", omittedReason: null });
    // Radiant 87bb5b3 (#96): Codex lists max and no longer lists minimal,
    // which every mapped Codex model refuses.
    expect(be.prepare(plan({ effort: "max" })).effort.applied).toBe("max");
    expect(be.prepare(plan({ effort: "minimal" })).effort.omittedReason).toContain("is not in the adapter efforts");
    expect(be.prepare(plan({ harness: "claude-code", effort: "max" })).effort.applied).toBe("max");
    expect(be.prepare(plan({ harness: "claude-code", effort: "minimal" })).effort.omittedReason).toContain("is not in the adapter efforts");
    expect(be.prepare(plan({ effort: null })).effort).toEqual({ applied: null, omittedReason: null });
  });

  // Protects: the hook quoting survives a real shell with quotes, spaces and
  // `$` in the paths. Fails if any argument is split or expanded.
  test("hook quoting through /bin/sh", async () => {
    expect(shQuote("it's $HOME")).toBe(`'it'\\''s $HOME'`);
    const odd = join(sb.root, "wt", "it's a $HOME `x`");
    const be = herdr();
    const p = plan({ harness: "claude-code", effort: "low", worktreePath: odd });
    const settings = JSON.parse(hookSettings(p));
    expect(settings.hooks.WorktreeCreate[0].hooks[0].type).toBe("command");
    const { outcome } = await launch(be, p);
    expect(outcome.kind).toBe("ready");
    expect(existsSync(odd)).toBe(true);
    expect(git(sb.repo, ["rev-parse", p.branch], sb.env).stdout).toBe(p.baseCommit);
  });
});

describe("launch (H5, H6, H7)", () => {
  // Protects: the Codex arguments of Spec 2.5 and the order of resources.
  // Since revision 0.15 the session opens in the worktree the core created,
  // and the backend creates no worktree (W2). Fails if a flag changes, a
  // resource is reported late, or herdr worktree create comes back.
  test("codex", async () => {
    const be = herdr(null);
    const p = plan();
    const { outcome, kinds } = await launch(be, p);
    expect(outcome).toEqual({ kind: "ready", ids: { workspace: "w1", tab: "w1:t1", pane: "w1:p1" } });
    expect(kinds).toEqual(["tab", "pane", "agent"]);
    const [create, start] = fake.calls();
    expect(create).toEqual(["tab", "create", "--workspace", "w1", "--cwd", p.worktreePath, "--label", p.label, "--no-focus"]);
    expect(start).toEqual(["agent", "start", p.agentName, "--kind", "codex", "--pane", "w1:p1", "--timeout", "90000", "--", "-c", "check_for_update_on_startup=false", "--model", "gpt-6.1-sol", "-c", "model_reasoning_effort=medium"]);
  });

  // Protects: Spec 2.5, revision 0.16: every Codex launch turns off the
  // update check for that session, with or without an effort, so a pending
  // update never stops the launch; Claude Code gets no such flag. Fails if
  // the override is dropped, tied to the effort, or passed to Claude Code.
  test("codex skips its update check", async () => {
    const off = ["-c", "check_for_update_on_startup=false"];
    const startOf = async (harness: string, effort: string | null, n: number) => {
      const p = plan({ harness, effort, agentName: `dz-u00000000000000${n}`, branch: `radiant/u-${n}`, worktreePath: join(sb.root, "wt", `u-${n}`) });
      await launch(herdr(), p);
      const start = fake.calls().find((c) => c[2] === "agent" && c[3] === "start" && c[4] === p.agentName) ?? [];
      return start.slice(start.indexOf("--") + 1);
    };
    expect(await startOf("codex", null, 1)).toEqual([...off, "--model", "gpt-6.1-sol"]);
    expect((await startOf("codex", "high", 2)).slice(0, 2)).toEqual(off);
    expect((await startOf("claude-code", "low", 3)).join(" ")).not.toContain("check_for_update");
  });

  // Protects: the Claude Code arguments, with the agent entering the
  // worktree the core created through the hook. Fails if the worktree flags,
  // settings or order change, or the backend reports a worktree.
  test("claude-code", async () => {
    const be = herdr(null);
    const p = plan({ harness: "claude-code", model: "claude-sonnet-5-5", effort: "low" });
    const { outcome, kinds } = await launch(be, p);
    expect(outcome.kind).toBe("ready");
    expect(kinds).toEqual(["tab", "pane", "agent"]);
    const [create, start] = fake.calls();
    expect(create).toEqual(["tab", "create", "--workspace", "w1", "--cwd", sb.repo, "--label", p.label, "--no-focus"]);
    expect(start).toEqual(["agent", "start", p.agentName, "--kind", "claude", "--pane", "w1:p1", "--timeout", "90000", "--", "--worktree", p.agentName, "--settings", hookSettings(p), "--model", "claude-sonnet-5-5", "--effort", "low"]);
  });

  // Protects: the postcondition fails on the cwd, on a missing branch and
  // on a branch at another commit. Fails if any of them launches.
  test("claude-code postcondition failures", async () => {
    fake.script({ hook: "wrong-path" });
    const cwd = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-a000000000000001", branch: "radiant/a", worktreePath: join(sb.root, "wt", "a") }));
    expect(cwd.outcome.kind).toBe("failed");
    expect(cwd.outcome.kind === "failed" && cwd.outcome.reason).toContain("agent cwd");

    // No branch and no worktree: the backend is launched directly, without
    // the core's creation, so only the postcondition can catch it.
    fake.script({ hook: "skip", cwd: "root" });
    const be0 = herdr();
    const p0 = plan({ harness: "claude-code", agentName: "dz-a000000000000002", branch: "radiant/b", worktreePath: join(sb.root, "wt", "b") });
    const missingCreated: Created[] = [];
    const missing = await be0.launch(p0, be0.prepare(p0), (r) => missingCreated.push(r));
    expect(missing.kind === "failed" && missing.reason).toContain("does not exist");
    expect(missingCreated.map((c) => c.kind)).not.toContain("worktree");

    fake.script({ hook: "run", cwd: "worktree" });
    const be = herdr();
    const p = plan({ harness: "claude-code", agentName: "dz-a000000000000003", branch: "radiant/c", worktreePath: join(sb.root, "wt", "c") });
    // The worktree is created at p.baseCommit; the postcondition expects
    // another commit.
    expect(git(sb.repo, ["worktree", "add", "-q", "-b", p.branch, p.worktreePath, p.baseCommit], sb.env).code).toBe(0);
    const other = sb.commit("outro.txt", "x\n", "outro commit");
    const created: Created[] = [];
    const outcome = await be.launch({ ...p, baseCommit: other }, be.prepare(p), (r) => created.push(r));
    expect(outcome.kind === "failed" && outcome.reason).toContain("instead of base commit");
  });

  // Protects: Spec 2.5, revision 0.9: a blocked Claude Code startup is
  // blocked only when the postcondition holds. Fails if a blocked startup
  // without a checked worktree can be resumed.
  test("blocked startup", async () => {
    fake.script({ start: { claude: "not_ready", codex: "not_ready" } });
    const codex = await launch(herdr(), plan({ agentName: "dz-b000000000000001", branch: "radiant/d", worktreePath: join(sb.root, "wt", "d") }));
    expect(codex.outcome.kind).toBe("blocked");
    expect(codex.kinds).toEqual(["tab", "pane", "agent"]);

    const ok = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-b000000000000002", branch: "radiant/e", worktreePath: join(sb.root, "wt", "e") }));
    expect(ok.outcome.kind).toBe("blocked");

    fake.script({ hook: "skip", cwd: "root" });
    const unchecked = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-b000000000000003", branch: "radiant/f", worktreePath: join(sb.root, "wt", "f") }));
    expect(unchecked.outcome.kind).toBe("failed");
    expect(unchecked.kinds).toEqual(["tab", "pane", "agent"]);
  });

  // Protects: finding R3 of the seventh verification, on a blocked startup
  // with the session in the right worktree, the branch is still checked:
  // missing, or moved off the base commit, the launch fails. Fails if a
  // blocked startup skips the Git check, which a wrong cwd used to hide.
  test("blocked startup with the right cwd and a bad branch", async () => {
    fake.script({ start: { claude: "not_ready", codex: "not_ready" }, hook: "then-drop-branch" });
    const dropped = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-b000000000000004", branch: "radiant/n", worktreePath: join(sb.root, "wt", "n") }));
    expect(dropped.outcome.kind).toBe("failed");
    expect(dropped.outcome.kind === "failed" ? dropped.outcome.reason : "").toContain("branch radiant/n does not exist");
    expect(dropped.outcome.kind === "failed" ? dropped.outcome.reason : "").not.toContain("cwd");

    fake.script({ hook: "then-move-branch" });
    const moved = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-b000000000000005", branch: "radiant/o", worktreePath: join(sb.root, "wt", "o") }));
    expect(moved.outcome.kind).toBe("failed");
    expect(moved.outcome.kind === "failed" ? moved.outcome.reason : "").toContain("instead of base commit");
    expect(moved.outcome.kind === "failed" ? moved.outcome.reason : "").not.toContain("cwd");
  });

  // Protects: finding R2 of the seventh verification, an error of
  // `herdr agent get` during the Claude Code postcondition reaches the
  // failure with the command and the herdr error. Fails if it turns into a
  // bare unknown cwd.
  test("an agent get error during the postcondition", async () => {
    fake.script({ agentGet: "error" });
    const r = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-b000000000000006", branch: "radiant/p", worktreePath: join(sb.root, "wt", "p") }));
    expect(r.outcome.kind).toBe("failed");
    const reason = r.outcome.kind === "failed" ? r.outcome.reason : "";
    expect(reason).toContain("herdr agent get: agent_not_found: agent query failed");
  });

  // Protects: findings E2 of the eighth verification and J2 and J3 of the
  // ninth, an `agent get` answer that does not say where this agent is
  // fails the postcondition with the command named, on a ready and on a
  // blocked startup: an empty answer, no cwd, an empty cwd, or another
  // agent's answer whose cwd is the worktree. Fails if any of them passes
  // or becomes a bare unknown cwd.
  const getCases = [
    ["empty", "herdr agent get: response is missing this agent's name"],
    ["no-cwd", "herdr agent get: response is missing agent.foreground_cwd"],
    ["empty-cwd", "herdr agent get: response is missing agent.foreground_cwd"],
    ["other-agent", "herdr agent get: response is missing this agent's name"],
  ] as const;
  for (const startup of ["ready", "not_ready"] as const) {
    test(`agent get answers that do not place this agent, ${startup} startup`, async () => {
      let n = 0;
      for (const [mode, said] of getCases) {
        n++;
        // The agent itself stays at the project root; only the answer under
        // test could place it in the worktree.
        fake.script({ agentGet: mode, start: { claude: startup, codex: startup }, cwd: mode === "other-agent" ? "root" : "worktree" });
        const id = `${startup === "ready" ? "a" : "b"}${n}`;
        const r = await launch(herdr(), plan({ harness: "claude-code", agentName: `dz-c0000000000000${n}${startup === "ready" ? "a" : "b"}`, branch: `radiant/get-${id}`, worktreePath: join(sb.root, "wt", `get-${id}`) }));
        expect(r.outcome.kind, mode).toBe("failed");
        expect(r.outcome.kind === "failed" ? r.outcome.reason : "", mode).toContain(said);
      }
    });
  }

  // Protects: a pane whose shell is not ready yet is retried, in both modes,
  // and a pane that stays busy ends in failed. Fails if the first
  // agent_pane_busy ends the launch, as the smoke of 2026-10-31 showed.
  test("agent start retried while the pane is busy", async () => {
    fake.script({ paneBusy: 2 });
    const codex = await launch(herdr(), plan());
    expect(codex.outcome.kind).toBe("ready");
    fake.script({ paneBusy: 2 });
    const claude = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-d000000000000001", branch: "radiant/h", worktreePath: join(sb.root, "wt", "h") }));
    expect(claude.outcome.kind).toBe("ready");
    const starts = fake.calls().filter((c) => c[2] === "agent" && c[3] === "start");
    expect(starts).toHaveLength(6);
    fake.script({ paneBusy: 100 });
    const busy = await launch(herdr("dz-test", { paneReadyWaitMs: 300 }), plan({ agentName: "dz-d000000000000002", branch: "radiant/i", worktreePath: join(sb.root, "wt", "i") }));
    expect(busy.outcome.kind === "failed" && busy.outcome.reason).toContain("agent_pane_busy");
  });

  test("agent start error", async () => {
    fake.script({ start: { codex: "error" } });
    const r = await launch(herdr(), plan());
    expect(r.outcome.kind === "failed" && r.outcome.reason).toContain("herdr agent start: agent_start_failed");
  });

  // Protects: H6, a Claude Code agent start that fails after the hook ran
  // still lists the worktree in created (finding F2). Fails if the worktree
  // is checked only on the success path.
  // Protects: H5 and H6, a success that does not name this agent, or a
  // broken answer, is a failed launch that still lists what exists
  // (findings N2 and N4). Fails if an unconfirmed agent is recorded or the
  // hook's worktree is lost.
  test("unconfirmed or broken agent start", async () => {
    fake.script({ start: { codex: "ok-empty" } });
    const empty = await launch(herdr(), plan());
    expect(empty.outcome.kind === "failed" && empty.outcome.reason).toContain("confirmation is missing agent");
    expect(empty.kinds).toEqual(["tab", "pane"]);

    fake.script({ start: { claude: "garbage" } });
    const broken = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-f000000000000001", branch: "radiant/k", worktreePath: join(sb.root, "wt", "k") }));
    expect(broken.outcome.kind === "failed" && broken.outcome.reason).toContain("is not JSON");
    expect(broken.kinds).toEqual(["tab", "pane"]);
  });

  test("claude-code agent start error after the hook", async () => {
    fake.script({ start: { claude: "error" } });
    const r = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-e000000000000001", branch: "radiant/j", worktreePath: join(sb.root, "wt", "j") }));
    expect(r.outcome.kind).toBe("failed");
    expect(r.kinds).toEqual(["tab", "pane"]);
  });
});

describe("send and close (H8, H9)", () => {
  // Protects: each prompt outcome maps to Spec 2.5. Fails if a stalled send
  // is taken as sent or as not sent.
  test("send outcomes", async () => {
    const be = herdr();
    await launch(be, plan());
    expect(await be.send("dz-0123456789abcdef", "linha 1\nlinha 2")).toBe("sent");
    const prompt = fake.calls().find((c) => c[2] === "agent" && c[3] === "prompt") ?? [];
    expect(prompt.slice(2)).toEqual(["agent", "prompt", "dz-0123456789abcdef", "linha 1\nlinha 2", "--wait", "--until", "working", "--until", "blocked", "--timeout", "30000"]);
    fake.script({ prompt: "agent_not_ready" });
    expect(await be.send("dz-0123456789abcdef", "x")).toBe("not-ready");
    fake.script({ prompt: "agent_prompt_stalled" });
    await expect(be.send("dz-0123456789abcdef", "x")).rejects.toThrow("herdr agent prompt: agent_prompt_stalled");
    fake.script({ prompt: "ok" });
    fake.setAgentStatus("dz-0123456789abcdef", "blocked");
    expect(await be.send("dz-0123456789abcdef", "x")).toBe("not-ready");
    await expect(be.send("dz-ffffffffffffffff", "x")).rejects.toThrow("agent_not_found");
  });

  // Protects: H8, a success that is not a confirmation never counts as sent
  // (finding F1 of the TC-0002 verification). Fails if a result without the
  // agent's state, or a result with a non-zero exit, is taken as delivered.
  test("an unexpected success is not a confirmation", async () => {
    const be = herdr();
    await launch(be, plan());
    fake.script({ prompt: "ok-no-status" });
    await expect(be.send("dz-0123456789abcdef", "x")).rejects.toThrow("confirmation is missing agent state");
    fake.script({ prompt: "result-exit-1" });
    await expect(be.send("dz-0123456789abcdef", "x")).rejects.toThrow("unexpected_exit");
    // Finding N1 of the second verification: a confirmation about another
    // agent is not this agent's delivery.
    fake.script({ prompt: "other-agent" });
    await expect(be.send("dz-0123456789abcdef", "x")).rejects.toThrow("confirmation is for another agent");
  });

  // Protects: Spec 2.3 and 6, a structured herdr error that echoes the
  // request never brings it into the diagnosis (finding N3). Fails if the
  // error message is kept as it came.
  test("a structured error that echoes the request is redacted", async () => {
    const be = herdr();
    await launch(be, plan());
    fake.script({ prompt: "error-echo" });
    const request = "Demerzel: task TC-0099.1.\nRead the pointers below and carry out the task in the indicated role.";
    const error = await be.send("dz-0123456789abcdef", request).catch((e: unknown) => e);
    expect(String((error as Error).message)).toContain("prompt_failed: could not send: [request]");
    expect(String((error as Error).message)).not.toContain("Read the pointers");
    expect(String((error as Error).message)).not.toContain("Demerzel: task");
  });

  // A partial echo is redacted too, even when the full request is absent.
  test("a single echoed line uses the English redaction placeholder", () => {
    const request = "private request header\nprivate request details";
    expect(redact("agent replied: private request details", request)).toBe("agent replied: [request]");
  });

  // Protects: H13 and Spec 6, a broken answer never copies the request into
  // the diagnosis (finding F4). Fails if the raw body is quoted.
  test("a non-JSON answer does not quote the request", async () => {
    const be = herdr();
    await launch(be, plan());
    fake.script({ prompt: "echo-garbage" });
    const error = await be.send("dz-0123456789abcdef", "PEDIDO-SECRETO-91c2").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BackendError);
    expect(String((error as Error).message)).not.toContain("PEDIDO-SECRETO-91c2");
  });

  // Protects: X2 requires a confirmed tab close, not an empty success answer.
  // Fails if close reports success while the task tab remains open.
  test("an empty close answer is not a close", async () => {
    const be = herdr();
    await launch(be, plan());
    fake.script({ closeAnswer: "empty" });
    await expect(be.closeTab("w1:t1")).rejects.toThrow("Close confirmation has no type ok");
    expect(fake.state().workspaces).toHaveLength(1);
  });

  test("close", async () => {
    const be = herdr();
    await launch(be, plan());
    await be.closeTab("w1:t1");
    expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
    await be.closeTab("w1:t1");
    fake.script({ running: false });
    await expect(be.closeTab("w1:t1")).rejects.toBeInstanceOf(BackendError);
  });
});

describe("no permission flag reaches a harness or herdr (H10)", () => {
  // Protects: Spec 2.5 and 6. Fails if any call carries a permission,
  // bypass, sandbox or trust flag.
  test("all calls of both modes", async () => {
    const be = herdr();
    await launch(be, plan());
    await launch(be, plan({ harness: "claude-code", agentName: "dz-c000000000000001", branch: "radiant/g", worktreePath: join(sb.root, "wt", "g") }));
    await be.send("dz-0123456789abcdef", "x");
    for (const call of fake.calls()) for (const arg of call) expect(arg).not.toMatch(PERMISSION);
  });
});

describe("the core with the herdr backend (H13)", () => {
  // Protects: a full dispatch through the herdr backend, and a snapshot that
  // fails after the probe as a refusal with the herdr command. Fails if the
  // exception escapes or the message loses the command.
  test("dispatch and a broken snapshot", async () => {
    const be = herdr(null);
    const d = await dispatch({ task: task({ harness: "claude-code", model: "claude-sonnet-5-5", effort: "low" }), humanApproved: false }, ctx(be));
    expect(d.code).toBe(0);
    const t = d.envelope.tasks[0];
    expect(t?.agent).toBe("working");
    expect(t?.backend_ids.workspace).toBe("w1");
    const record = JSON.parse(readFileSync(join(resolveProject(sb.repo, fake.env)?.dir ?? "", "tasks", "TC-0099.1.json"), "utf8"));
    expect(record.preparation.settings).toBe(hookSettings({ ...plan({ harness: "claude-code" }), agentName: record.agent_name, label: `TC-0099.1 ${record.agent_name}`, branch: record.branch, worktreePath: record.worktree, baseCommit: record.base.commit, model: "claude-sonnet-5-5", effort: "low" }));
    expect(fake.state().tabs.find((t) => t.id === record.backend_ids.tab)?.label).toBe(`TC-0099.1 ${record.agent_name}`);

    fake.script({ snapshot: "garbage" });
    const s = await status({ ids: [], all: false }, ctx(herdr(null)));
    expect(s.code).toBe(2);
    expect(s.envelope.refusal?.message).toContain("herdr api snapshot");
  });
});

describe("lost or broken confirmations (third verification of TC-0002)", () => {
  // Protects: T4/F1 reconcile a lost creation answer to the task's own tab.
  // Fails if confirmed tab or pane resources are omitted and cannot be closed.
  test("a creation that answers badly after creating", async () => {
    fake.script({ createAnswer: "garbage-after" });
    const codex = await launch(herdr(), plan());
    expect(codex.outcome.kind).toBe("failed");
    expect(codex.kinds).toEqual(["tab", "pane"]);
    expect(codex.outcome.ids.workspace).toBe("w1");

    const claude = await launch(herdr(), plan({ taskId: "TC-0099.2", harness: "claude-code", agentName: "dz-g000000000000001", label: "TC-0099.2 dz-g000000000000001", branch: "radiant/l", worktreePath: join(sb.root, "wt", "l") }));
    expect(claude.kinds).toEqual(["tab", "pane"]);
    expect(claude.outcome.ids.workspace).toBe("w1");
  });

  // Protects: X1 closes the reconciled task tab after a lost creation answer.
  // Fails if the unit's tab stays open or the neighboring human tab disappears.
  test("close after a lost creation answer closes only the task tab", async () => {
    fake.script({ createAnswer: "garbage-after" });
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
    expect(d.envelope.tasks[0]?.backend_ids.workspace).not.toBeNull();
    expect((await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)))).code).toBe(0);
    expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
  });

  // Protects: T4 rejects an empty tab.workspace_id and reconciles within the
  // recorded workspace. Fails if the partial answer confirms an ID or close
  // fails to remove the recovered tab while preserving its human neighbor.
  for (const harness of ["codex", "claude-code"]) {
    test(`an empty workspace ID in the creation answer, ${harness}`, async () => {
      fake.script({ createAnswer: "empty-workspace-id" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids.workspace).toBe("w1");
      fake.script({ createAnswer: "ok" });
      const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
      expect(c.code).toBe(0);
      expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
    });
  }

  // Protects: S4 refuses a snapshot with a missing workspace label before close.
  // Fails if a malformed snapshot is accepted and recovery or close writes state.
  test("close after a lost creation answer and a snapshot without labels", async () => {
    fake.script({ createAnswer: "garbage-after", snapshot: "fail-once-with-workspace" });
    const d = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    expect(d.envelope.tasks[0]?.backend_ids.tab).toBeNull();
    fake.script({ relation: "workspace-without-label" });
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.code).toBe(2);
    expect(c.envelope.refusal?.code).toBe("backend-unavailable");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().workspaces).toHaveLength(1);
  });

  // Protects: finding K2 of the tenth verification, a creation answer
  // without the tab is not a confirmed launch; the launch fails, and the
  // reconciliation lists every resource that exists, in both modes. Fails
  // if the launch goes on with the tab missing from the registry.
  for (const harness of ["codex", "claude-code"]) {
    test(`a creation answer without the tab, ${harness}`, async () => {
      fake.script({ createAnswer: "no-tab" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids).toEqual({ workspace: "w1", tab: "w1:t1", pane: "w1:p1" });
      expect(d.envelope.tasks[0]?.created.map((c) => c.kind)).toEqual(["worktree", "tab", "pane"]);
    });

    // Protects: T4 confirms no tab or pane from a partial creation answer.
    // Fails if a lost reconciliation leaves either unconfirmed ID recorded.
    test(`a creation answer without the root pane and a lost reconciliation, ${harness}`, async () => {
      fake.script({ createAnswer: "no-pane", snapshot: "fail-once-with-workspace" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids).toEqual({ workspace: "w1", tab: null, pane: null });
      fake.script({ createAnswer: "ok" });
      expect((await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)))).code).toBe(0);
      expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
    });
  }

  // Protects: T4 rejects contradictory workspace IDs; F1 reconciles the tab
  // only inside the recorded project workspace. Fails if a wrong ID is
  // adopted or closing the failed task affects its working neighbor.
  for (const harness of ["codex", "claude-code"]) {
    test(`a creation answer that names another workspace, ${harness}`, async () => {
      const first = await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
      expect(first.code).toBe(0);
      expect(fake.state().agents[0]?.status).toBe("working");
      fake.script({ createAnswer: "other-workspace-id" });
      const second = await dispatch({ task: task({ id: "TC-0099.2", harness, branch: "radiant/TC-0099.2", writes: ["src/TC-0099.2/"] }), humanApproved: false }, ctx(herdr(null)));
      expect(second.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(second.envelope.tasks[0]?.backend_ids).toEqual({ workspace: "w1", tab: "w1:t2", pane: "w1:p2" });
      fake.script({ createAnswer: "ok" });
      expect((await close({ id: "TC-0099.2", discardWorktree: false }, ctx(herdr(null)))).code).toBe(0);
      expect(fake.state().workspaces.map((w) => w.id)).toEqual(["w1"]);
      expect(fake.state().agents.map((a) => a.status)).toEqual(["working"]);
    });

    // Protects: L1 for the tab, a tab ID that contradicts the root pane's
    // tab is not recorded; the reconciliation gives the real one. Fails if
    // the answer's tab ID reaches the registry.
    test(`a creation answer whose tab contradicts the root pane, ${harness}`, async () => {
      fake.script({ createAnswer: "other-tab-id" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids).toEqual({ workspace: "w1", tab: "w1:t1", pane: "w1:p1" });
      expect(String(d.envelope.tasks[0]?.created.map((c) => JSON.stringify(c)))).not.toContain("w-outro");
    });

    // Protects: T4 requires tab.workspace_id even when the pane names it.
    // Fails if either ID is adopted from that partial answer after a lost
    // reconciliation; only the pre-existing workspace decision may remain.
    test(`a creation answer without tab.workspace_id and a lost reconciliation, ${harness}`, async () => {
      fake.script({ createAnswer: "no-tab-workspace", snapshot: "fail-once-with-workspace" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids).toEqual({ workspace: "w1", tab: null, pane: null });
      expect(d.envelope.tasks[0]?.created.map((c) => c.kind)).toEqual(["worktree"]);
    });
  }

  // Protects: S3 refuses duplicate task tab labels within one workspace.
  // Fails if close chooses the first candidate or publishes recovery.
  test("close with two tabs under the task's label in one workspace", async () => {
    fake.script({ createAnswer: "garbage-after", snapshot: "fail-once-with-workspace" });
    await dispatch({ task: task(), humanApproved: false }, ctx(herdr(null)));
    const path = fake.env["FAKE_HERDR_STATE"]!;
    const state = JSON.parse(readFileSync(path, "utf8"));
    const original = state.tabs.find((t: { id: string }) => t.id === "w1:t1");
    state.tabs.push({ ...original, id: "duplicate", tab: "duplicate", pane: "duplicate-pane" });
    writeFileSync(path, JSON.stringify(state));
    const before = sb.tasksSnapshot();
    const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
    expect(c.envelope.refusal?.code).toBe("backend-unavailable");
    expect(sb.tasksSnapshot()).toEqual(before);
    expect(fake.state().tabs).toHaveLength(3);
  });

  // Protects: F1/X1 recover an unrecorded tab by label in its recorded workspace.
  // Fails if close leaves that tab open or removes the neighboring human tab.
  for (const harness of ["codex", "claude-code"]) {
    test(`close after a lost creation answer and a lost reconciliation, ${harness}`, async () => {
      fake.script({ createAnswer: "garbage-after", snapshot: "fail-once-with-workspace" });
      const d = await dispatch({ task: task({ harness }), humanApproved: false }, ctx(herdr(null)));
      expect(d.envelope.tasks[0]?.lifecycle).toBe("launch-failed");
      expect(d.envelope.tasks[0]?.backend_ids.tab).toBeNull();
      expect(fake.state().workspaces).toHaveLength(1);
      const id = fake.state().tabs.find((t) => t.id !== "w1:t0")?.id;

      const c = await close({ id: "TC-0099.1", discardWorktree: false }, ctx(herdr(null)));
      expect(c.code).toBe(0);
      expect(c.envelope.tasks[0]?.backend_ids.tab).toBe(id);
      expect(fake.state().tabs.map((t) => t.id)).toEqual(["w1:t0"]);
      expect(fake.calls().filter((call) => call[0] === "tab" && call[1] === "close")).toEqual([["tab", "close", id ?? "missing"]]);
    });
  }

  // Protects: a success that created nothing lists nothing. Fails if a
  // worktree is recorded on the answer alone.
  test("an empty success that created nothing", async () => {
    fake.script({ createAnswer: "empty-noop" });
    const r = await launch(herdr(), plan());
    expect(r.outcome.kind).toBe("failed");
    expect(r.kinds).toEqual([]);
  });

  // Protects: an agent that started but whose answer broke is listed
  // (finding T3). Fails if the live agent is left out of the registry.
  test("an agent that started but answered badly", async () => {
    fake.script({ start: { codex: "started-garbage", claude: "started-garbage" } });
    const codex = await launch(herdr(), plan());
    expect(codex.outcome.kind).toBe("failed");
    expect(codex.kinds).toEqual(["tab", "pane", "agent"]);
    const claude = await launch(herdr(), plan({ harness: "claude-code", agentName: "dz-g000000000000002", label: "TC-0099.3 dz-g000000000000002", branch: "radiant/m", worktreePath: join(sb.root, "wt", "m") }));
    expect(claude.kinds).toEqual(["tab", "pane", "agent"]);
  });

  // Protects: Spec 2.3 and 6, the request never comes back through any field
  // of the answer (finding T1). Fails if the code, the name or the state
  // carries the request into the diagnosis.
  test("the request echoed in code, name or state is redacted", async () => {
    const be = herdr();
    await launch(be, plan());
    const request = "Demerzel: task TC-0099.1. Read the pointers below and carry out the task in the indicated role.";
    for (const mode of ["echo-code", "echo-name", "echo-status"] as const) {
      fake.script({ prompt: mode });
      const error = await be.send("dz-0123456789abcdef", request).catch((e: unknown) => e);
      expect(error, mode).toBeInstanceOf(BackendError);
      expect(String((error as Error).message), mode).not.toContain("Read the pointers");
    }
  });
});

describe("required cases of section 11 (finding T4)", () => {
  // Protects: a path with a line break never reaches herdr. Fails if the
  // check is removed and herdr is called.
  test("a line break in the worktree path", async () => {
    const r = await launch(herdr(), plan({ harness: "claude-code", worktreePath: join(sb.root, "wt", "a\nb") }));
    expect(r.outcome.kind === "failed" && r.outcome.reason).toContain("a path with a line break");
    expect(fake.calls()).toEqual([]);
  });

  // Protects: S1 keeps a workspace without inventing a tab or pane for it.
  // Fails if workspace mapping manufactures a tab in the separate tab list.
  test("a workspace without a tab", async () => {
    fake.script({ extraWorkspaces: [{ workspace_id: "w9", label: "solto" }] });
    const snap = await herdr().snapshot();
    expect(snap.workspaces).toContainEqual({ id: "w9", label: "solto" });
    expect(snap.tabs.some((t) => t.workspace === "w9")).toBe(false);
  });
});

describe("worktrees created and prepared by the core (TC-0004)", () => {
  // Protects: W2, no `herdr worktree create` is left in src/. Fails if the
  // backend goes back to creating worktrees through herdr.
  test("no herdr worktree create in src", () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
    const src = join(import.meta.dir, "..", "..", "src");
    const offenders = walk(src).filter((path) => /["']worktree["'],\s*["']create["']|herdr worktree create/.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });

  // Protects: W3, the hook only prints the path, quoted for POSIX sh, and
  // its settings are recorded in `recorded`. Fails if the hook creates
  // anything or the settings are recorded late.
  test("the hook only prints the path", async () => {
    const odd = join(sb.root, "wt", "it's a $HOME `x`");
    const settings = JSON.parse(hookSettings(plan({ harness: "claude-code", worktreePath: odd })));
    expect(settings).toEqual({ hooks: { WorktreeCreate: [{ hooks: [{ type: "command", command: `printf '%s' ${shQuote(odd)}` }] }] } });
    const out = Bun.spawnSync(["/bin/sh", "-c", settings.hooks.WorktreeCreate[0].hooks[0].command]);
    expect(out.stdout.toString()).toBe(odd);
    expect(existsSync(odd)).toBe(false);

    const d = await dispatch({ task: task({ harness: "claude-code", model: "claude-sonnet-5-5" }), humanApproved: false }, ctx(herdr(null)));
    expect(d.code).toBe(0);
    const dir = resolveProject(sb.repo, fake.env)?.dir ?? "";
    const record = JSON.parse(readFileSync(join(dir, "tasks", "TC-0099.1.json"), "utf8"));
    expect(JSON.parse(record.preparation.settings).hooks.WorktreeCreate[0].hooks[0].command).toBe(`printf '%s' ${shQuote(record.worktree)}`);
    expect(record.history.findIndex((h: { event: string }) => h.event === "recorded")).toBe(0);
  });

  // Protects: W1, W5 and P7 through the herdr backend, in both harnesses:
  // the core creates the worktree with no Git hook, prepares it, and only
  // then herdr opens the session, with Codex in the worktree and Claude
  // Code at the root entering it. Fails if a hook runs, the session opens
  // before the preparation, or Codex starts outside the worktree.
  for (const harness of ["codex", "claude-code"]) {
    test(`prepared before the session, ${harness}`, async () => {
      const fx = prepareFixture(sb);
      const base = fx.commit({ schema: 1, prepare: [["bun", "prep/record.ts", "herdr"]] });
      const marker = join(sb.root, "hook-ran");
      const hooks = join(sb.repo, git(sb.repo, ["rev-parse", "--git-path", "hooks"], sb.env).stdout);
      mkdirSync(hooks, { recursive: true });
      writeFileSync(join(hooks, "post-checkout"), `#!/bin/sh\n: > '${marker}'\n`, { mode: 0o755 });
      let callsAtPrepared = -1;
      const context = { ...ctx(herdr(null)), trace: (event: string) => {
        if (event === "wrote:prepared") callsAtPrepared = fake.calls().filter((c) => !(c[0] === "api" || c[0] === "status")).length;
      } };
      const d = await dispatch({ task: task({ harness, base, model: harness === "codex" ? "gpt-6.1-sol" : "claude-sonnet-5-5" }), humanApproved: false }, context);
      expect(d.code).toBe(0);
      const worktree = d.envelope.tasks[0]?.worktree ?? "";
      expect(existsSync(join(worktree, "prepared", "herdr.json"))).toBe(true);
      expect(existsSync(marker)).toBe(false);
      expect(callsAtPrepared).toBe(0);
      const create = fake.calls().find((c) => c[0] === "tab" && c[1] === "create") ?? [];
      expect(create[create.indexOf("--cwd") + 1]).toBe(harness === "codex" ? worktree : sb.repo);
      expect(fake.state().agents[0]?.cwd).toBe(worktree);
    });
  }
});
