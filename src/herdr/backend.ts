import { existsSync, realpathSync } from "node:fs";
import { BackendError, type Backend, type CheckOutcome, type LaunchCheck, type LaunchOutcome, type LaunchPlan, type Preparation, type Probe, type SendOutcome, type Snapshot, type SnapshotAgentStatus, type WorkspaceLookup } from "../core/backend.ts";
import type { Env } from "../core/env.ts";
import { git } from "../core/git.ts";
import type { BackendIds, Created } from "../core/types.ts";
import { resolveWorkspace } from "../core/workspace.ts";
import { findTab } from "../core/tab.ts";
import { join } from "node:path";
import { writeAgySettings, installGuard, checkGuard } from "./agy/index.ts";
import { guardEnvironment } from "./agy/policy.ts";
import type { HerdrConfig } from "./config.ts";
import { field, Herdr, ident, text } from "./run.ts";

// The herdr implementation of the core backend (Spec 2.5, revision 0.9).

const MINIMUM = "0.9.0";

export type LaunchFacts = {
  harnesses: ReadonlyMap<string, { cli: string; efforts: readonly string[] }>;
  access: ReadonlyMap<string, "read" | "write">;
};
const AGENT_STATUS = new Set<SnapshotAgentStatus>(["working", "blocked", "idle", "done", "unknown"]);
// Spec 2.5: every agent the Demerzel launches is named `dz-` plus 16 hex.
const DEMERZEL_AGENT = /^dz-[0-9a-f]{16}$/;
const TASK_LABEL = /^\S+ dz-[0-9a-f]{16}$/;

export type HerdrOptions = {
  startTimeoutMs?: number;
  // How long agent start is retried while the new pane's shell is not ready.
  paneReadyWaitMs?: number;
  promptTimeoutMs?: number;
  // How long the Claude Code postcondition waits for the agent's cwd.
  postconditionWaitMs?: number;
};

export function shQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

// A whole semantic version 2.0.0, or null: three numeric parts, an
// optional prerelease and optional build metadata, with no empty
// identifier and no leading zero in a numeric one. This is the pattern the
// semver specification publishes. Nothing is parsed in part.
const IDENT = "(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)";
const VERSION = new RegExp(`^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-(${IDENT}(?:\\.${IDENT})*))?(?:\\+[0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*)?$`);

export function parseVersion(version: string): { parts: [number, number, number]; prerelease: boolean } | null {
  const m = VERSION.exec(version);
  if (m === null) return null;
  return { parts: [Number(m[1]), Number(m[2]), Number(m[3])], prerelease: m[4] !== undefined };
}

// Semantic version order: a malformed version never reaches the minimum,
// and a prerelease comes before its own release.
export function versionAtLeast(version: string, minimum: string): boolean {
  const a = parseVersion(version);
  const b = parseVersion(minimum);
  if (a === null || b === null) return false;
  for (let i = 0; i < 3; i++) {
    if (a.parts[i] !== b.parts[i]) return (a.parts[i] ?? 0) > (b.parts[i] ?? 0);
  }
  return !a.prerelease || b.prerelease;
}

// Spec 2.5, revision 0.15: the WorktreeCreate hook creates nothing. It only
// prints the path of the worktree the core already created and prepared,
// quoted for POSIX sh.
export function hookSettings(plan: LaunchPlan): string {
  const hook = `printf '%s' ${shQuote(plan.worktreePath)}`;
  return JSON.stringify({ hooks: { WorktreeCreate: [{ hooks: [{ type: "command", command: hook }] }] } });
}

// Spec 2.3 and 6: a diagnosis never carries the request. The whole text and
// each of its longer lines are taken out of a message before it is kept.
export function redact(message: string, request: string): string {
  // Short pieces are left alone: removing a one-letter request would
  // garble every word of the diagnosis.
  let out = request.trim().length >= 8 ? message.split(request).join("[request]") : message;
  for (const line of request.split("\n")) {
    const piece = line.trim();
    if (piece.length >= 8) out = out.split(piece).join("[request]");
  }
  return out;
}

function sameDir(a: string | null, b: string): boolean {
  if (a === null || !existsSync(a) || !existsSync(b)) return false;
  return realpathSync(a) === realpathSync(b);
}

export class HerdrBackend implements Backend {
  private herdr: Herdr;

  constructor(
    private env: Env,
    private config: HerdrConfig,
    private facts: LaunchFacts,
    private options: HerdrOptions = {},
  ) {
    this.herdr = new Herdr(env, config.session);
  }

  // Own keys only: a name such as constructor or __proto__ exists on every
  // object and is not a harness.
  harnessSupport(harness: string): CheckOutcome {
    const fact = this.facts.harnesses.get(harness);
    if (fact === undefined) return { ok: false, reason: `no adapter launch facts for ${harness}` };
    if (!["claude", "codex", "agy"].includes(fact.cli)) return { ok: false, reason: `${harness} uses cli ${fact.cli}, which the herdr backend cannot launch` };
    if (fact.cli === "agy" && this.config.launch?.agy === undefined) return { ok: false, reason: `${harness} uses cli agy, which needs herdr.launch.agy in the Demerzel configuration` };
    return { ok: true };
  }

  async probe(): Promise<Probe> {
    const down = (detail: string): Probe => ({ running: false, compatible: false, versionOk: false, version: null, minimum: MINIMUM, detail });
    let proc;
    try {
      proc = this.herdr.exec(["status", "--json"]);
    } catch (error) {
      return down(`herdr not found on PATH: ${error instanceof Error ? error.message : String(error)}`);
    }
    // A status run that fails is not a usable backend, whatever it printed.
    if (proc.exitCode !== 0) {
      const said = proc.stderr;
      return down(`herdr status --json exited with ${proc.exitCode ?? "?"}${said === "" ? "" : `: ${said.slice(0, 300)}`}`);
    }
    let data: unknown;
    try {
      data = JSON.parse(proc.stdout);
    } catch {
      const said = proc.stderr || proc.stdout;
      return down(`herdr status --json did not return JSON (exit ${proc.exitCode ?? "?"})${said === "" ? "" : `: ${said.slice(0, 300)}`}`);
    }
    const running = field(data, "server", "running") === true;
    const compatible = field(data, "server", "compatible") === true;
    const version = text(data, "server", "version");
    if (!running) return { ...down(`herdr server is stopped${text(data, "server", "session") ? ` in session ${text(data, "server", "session")}` : ""}`), version };
    const malformed = version === null || parseVersion(version) === null;
    const detail = !compatible ? "herdr client and server are incompatible" : malformed ? `malformed herdr server version: ${JSON.stringify(version)}` : null;
    return { running, compatible, versionOk: !malformed && versionAtLeast(version, MINIMUM), version, minimum: MINIMUM, detail };
  }

  async snapshot(): Promise<Snapshot> {
    const reply = this.herdr.run(["api", "snapshot"]);
    if (!reply.ok) throw new BackendError("herdr api snapshot", `${reply.code}: ${reply.message}`);
    const snap = field(reply.result, "snapshot");
    const list = (key: string): Record<string, unknown>[] => {
      const value = field(snap, key);
      if (!Array.isArray(value)) throw new BackendError("herdr api snapshot", `snapshot is missing list ${key}`);
      return value as Record<string, unknown>[];
    };
    const broken = (detail: string): never => {
      throw new BackendError("herdr api snapshot", detail);
    };
    const unique = (kind: string, ids: string[]): void => {
      const seen = new Set<string>();
      for (const id of ids) {
        if (seen.has(id)) broken(`duplicate ${kind} ${id}`);
        seen.add(id);
      }
    };
    // Every workspace, tab and pane comes with its IDs, and each pane sits
    // in a tab of its own workspace. The answer is checked whole before any
    // mapping: a missing or contradictory relation would let a present pane
    // look absent, and close would end a working agent.
    // Workspace labels select the project; tab labels recover an unrecorded tab.
    const workspaceRows = list("workspaces").map((w) => {
      const id = ident(w, "workspace_id") ?? broken("workspace has no workspace_id");
      return { id, label: text(w, "label") ?? broken(`workspace ${id} has no label`) };
    });
    unique("workspace", workspaceRows.map((w) => w.id));
    const workspaceIds = new Set(workspaceRows.map((w) => w.id));
    const tabRows = list("tabs").map((t) => {
      const id = ident(t, "tab_id") ?? broken("tab has no tab_id");
      const workspace = ident(t, "workspace_id") ?? broken(`tab ${id} has no workspace_id`);
      if (!workspaceIds.has(workspace)) broken(`tab ${id} belongs to workspace ${workspace} outside the snapshot`);
      const number = field(t, "number");
      if (typeof number !== "number" || !Number.isFinite(number)) broken(`tab ${id} has no number`);
      const label = text(t, "label") ?? broken(`Tab ${id} has no label`);
      return { id, workspace, label, number: number as number };
    });
    unique("tab", tabRows.map((t) => t.id));
    const taskLabels = tabRows.filter((t) => TASK_LABEL.test(t.label)).map((t) => JSON.stringify([t.workspace, t.label]));
    if (new Set(taskLabels).size !== taskLabels.length) broken("Duplicate task tab label in one workspace");
    const tabById = new Map(tabRows.map((t) => [t.id, t]));
    const paneRows = list("panes").map((p) => {
      const id = ident(p, "pane_id") ?? broken("pane has no pane_id");
      const tab = ident(p, "tab_id") ?? broken(`pane ${id} has no tab_id`);
      const workspace = ident(p, "workspace_id") ?? broken(`pane ${id} has no workspace_id`);
      if (tabById.get(tab)?.workspace !== workspace) broken(`pane ${id} is outside tab ${tab} in workspace ${workspace}`);
      return { id, tab, workspace };
    });
    unique("pane", paneRows.map((p) => p.id));
    const paneById = new Map(paneRows.map((p) => [p.id, p]));
    // Agents without a name are not the Demerzel's and are left out. A named
    // agent without its pane or state, two entries with one name, or an
    // agent whose tab or workspace contradicts its pane is a broken answer,
    // never an absent agent. An agent whose pane is not listed is lost
    // (Spec 2.3).
    const agents = list("agents").flatMap((a) => {
      const name = ident(a, "name");
      if (name === null) return [];
      const pane = ident(a, "pane_id");
      if (pane === null) return broken(`agent ${name} has no pane_id`);
      const raw = text(a, "agent_status") ?? broken(`agent ${name} has no agent_status`);
      const status = AGENT_STATUS.has(raw as SnapshotAgentStatus) ? (raw as SnapshotAgentStatus) : "unknown";
      const listed = paneById.get(pane);
      if (listed !== undefined) {
        const tab = ident(a, "tab_id");
        const workspace = ident(a, "workspace_id");
        if ((tab !== null && tab !== listed.tab) || (workspace !== null && workspace !== listed.workspace)) broken(`agent ${name} is in a different tab or workspace than pane ${pane}`);
      }
      return [{ name, status, pane, tab: listed?.tab ?? ident(a, "tab_id") }];
    });
    unique("agent", agents.map((a) => a.name));
    const tabs = tabRows.map(({ id, workspace, label }) => {
      const ownPanes = paneRows.filter((p) => p.tab === id);
      const withAgent = ownPanes.filter((p) => agents.some((a) => a.pane === p.id));
      const ours = withAgent.filter((p) => agents.some((a) => DEMERZEL_AGENT.test(a.name) && a.pane === p.id));
      if (ours.length > 1) broken(`Tab ${id} has Demerzel agents in ${ours.length} panes`);
      const pane = (ours[0] ?? withAgent[0] ?? ownPanes[0])?.id ?? null;
      return { id, workspace, label, pane };
    });
    return { agents, workspaces: workspaceRows, tabs };
  }

  resolveWorkspace(mainCheckout: string, snapshot: Snapshot): WorkspaceLookup {
    const labels = this.config.workspace_labels;
    return resolveWorkspace(mainCheckout, snapshot, labels !== undefined && Object.hasOwn(labels, mainCheckout) ? labels[mainCheckout] : undefined);
  }

  prepare(plan: LaunchPlan): Preparation {
    const fact = this.facts.harnesses.get(plan.harness);
    const cli = fact?.cli;
    const allowed = fact?.efforts ?? [];
    const effort = plan.effort === null
      ? { applied: null, omittedReason: null }
      : !allowed.includes(plan.effort)
        ? { applied: null, omittedReason: `effort ${plan.effort} is not in the adapter efforts of ${plan.harness} (${allowed.join(", ") || "none"})` }
        : cli === "agy"
          ? { applied: null, omittedReason: "cli agy takes no effort flag" }
          : { applied: plan.effort, omittedReason: null };
    const data: Record<string, unknown> = cli === "claude" ? { cli, worktreeName: plan.agentName, settings: hookSettings(plan) } : { cli };
    if (cli === "agy") {
      const config = this.config.launch?.agy;
      if (config !== undefined) {
        const autoApprove = config.auto_approve_allowlist ?? false;
        const home = this.env["HOME"] ?? "";
        const tabEnv: Record<string, string> = { ...config.env, HOME: home, [guardEnvironment.autoApprove]: autoApprove ? "1" : "0" };
        for (const name of guardEnvironment.cleared) tabEnv[name] = "";
        if (config.path_prepend?.length) tabEnv["PATH"] = [...config.path_prepend, ...(this.env["PATH"] ? [this.env["PATH"]] : [])].join(":");
        const access = this.facts.access.get(plan.role) ?? null;
        Object.assign(data, { settingsFile: join(plan.logDir, "agy-settings.json"), guardDir: config.guard_dir, autoApprove, trustedWorkspaces: config.trusted_workspaces ?? [], home, access, mode: access === "write" ? null : "plan", tabEnv: Object.keys(tabEnv).sort().map((name) => `${name}=${tabEnv[name]}`) });
      }
    }
    return { effort, data };
  }

  private modelArgs(plan: LaunchPlan, preparation: Preparation): string[] {
    const effort = preparation.effort.applied;
    // Spec 2.5: Codex skips its startup update check in the sessions
    // Demerzel opens, so a pending update never stops the launch.
    if (preparation.data["cli"] === "codex") {
      return ["-c", "check_for_update_on_startup=false", "--model", plan.model, ...(effort === null ? [] : ["-c", `model_reasoning_effort=${effort}`])];
    }
    if (preparation.data["cli"] === "agy") return ["--settings", String(preparation.data["settingsFile"]), ...(preparation.data["mode"] === "plan" ? ["--mode", "plan"] : []), "--model", plan.model];
    return ["--model", plan.model, ...(effort === null ? [] : ["--effort", effort])];
  }

  // Starts the agent and reads the answer as ready, blocked or failed. A pane
  // just opened may not have its shell ready yet; herdr then answers
  // agent_pane_busy and starts nothing, so trying again is safe. Ready needs
  // a confirmation that names this agent; any other success, a broken answer
  // or a transport error is failed, never thrown, so the caller can still
  // list what the launch created.
  private async startAgent(name: string, args: string[]): Promise<{ kind: "ready" | "blocked" } | { kind: "failed"; reason: string }> {
    const deadline = Date.now() + (this.options.paneReadyWaitMs ?? 10_000);
    for (;;) {
      let reply;
      try {
        reply = this.herdr.run(args);
      } catch (error) {
        return { kind: "failed", reason: error instanceof BackendError ? `${error.command}: ${error.detail}` : String(error) };
      }
      if (reply.ok) {
        const confirmed = text(reply.result, "agent", "name");
        if (confirmed === name) return { kind: "ready" };
        return { kind: "failed", reason: `herdr agent start: confirmation is missing agent ${name} (${confirmed ?? "no name"})` };
      }
      if (reply.code === "agent_not_ready") return { kind: "blocked" };
      if (reply.code !== "agent_pane_busy" || Date.now() >= deadline) return { kind: "failed", reason: `herdr agent start: ${reply.code}: ${reply.message}` };
      await Bun.sleep(250);
    }
  }

  // Runs one herdr command whose answer confirms a resource; a broken answer
  // is a failure reason, never an exception, so the launch can reconcile.
  private create(args: string[]): { ok: true; result: Record<string, unknown> } | { ok: false; reason: string } {
    const command = `herdr ${args.slice(0, 2).join(" ")}`;
    try {
      const reply = this.herdr.run(args);
      return reply.ok ? { ok: true, result: reply.result } : { ok: false, reason: `${command}: ${reply.code}: ${reply.message}` };
    } catch (error) {
      return { ok: false, reason: error instanceof BackendError ? `${error.command}: ${error.detail}` : String(error) };
    }
  }

  async launch(plan: LaunchPlan, preparation: Preparation, onCreated: (resource: Created) => void, onPreparation?: (patch: Record<string, unknown>) => void): Promise<LaunchOutcome> {
    const ids: BackendIds = { workspace: plan.projectWorkspace.id, tab: null, pane: null };
    const support = this.harnessSupport(plan.harness);
    if (!support.ok) return { kind: "failed", reason: support.reason, ids };
    const kind = preparation.data["cli"] as string;
    if (kind === "agy") {
      if (onPreparation === undefined) return { kind: "failed", reason: "agy launch needs onPreparation before any herdr call", ids };
      const d = preparation.data;
      const settings = writeAgySettings({ file: d["settingsFile"] as string, worktree: plan.worktreePath, home: d["home"] as string, trustedWorkspaces: d["trustedWorkspaces"] as string[] });
      if (!settings.ok) return { kind: "failed", reason: `agy settings: ${settings.message}`, ids };
      const installed = installGuard({ worktree: plan.worktreePath, guardDir: d["guardDir"] as string, autoApprove: d["autoApprove"] as boolean, env: this.env });
      if (!installed.ok) return { kind: "failed", reason: `agy ${installed.step}: ${installed.message}`, ids };
      const digests = { hooksSha256: installed.hooksSha256, settingsSha256: settings.settingsSha256 };
      onPreparation(digests);
      const checked = await this.verifyLaunch({ ...plan, preparation: { ...d, ...digests } });
      if (!checked.ok) return { kind: "failed", reason: checked.reason, ids };
    }

    // A resource enters the registry once, and only when it is confirmed.
    const reported = new Set<string>();
    const report = (resource: Created): void => {
      if (reported.has(resource.kind)) return;
      reported.add(resource.kind);
      if (resource.kind === "tab") ids.tab = resource.id;
      if (resource.kind === "pane") ids.pane = resource.id;
      onCreated(resource);
    };
    // A partial answer confirms nothing. Reconciliation is scoped to the
    // immutable recorded workspace and checks the candidate's agents.
    const reportSession = (result: Record<string, unknown>): { pane: string | null; reason: string } => {
      const tab = ident(result, "tab", "tab_id");
      const pane = ident(result, "root_pane", "pane_id");
      const whole = tab !== null && pane !== null
        && ident(result, "root_pane", "tab_id") === tab
        && ident(result, "tab", "workspace_id") === plan.projectWorkspace.id
        && ident(result, "root_pane", "workspace_id") === plan.projectWorkspace.id;
      if (!whole) return { pane: null, reason: "incomplete or contradictory tab and root_pane confirmation" };
      report({ kind: "tab", id: tab });
      report({ kind: "pane", id: pane });
      return { pane, reason: "" };
    };
    const failed = async (reason: string): Promise<LaunchOutcome> => {
      let snap: Snapshot | null = null;
      try { snap = await this.snapshot(); } catch { snap = null; }
      if (snap !== null) {
        const candidate = findTab({ id: plan.taskId, agent_name: plan.agentName, backend_ids: ids, project_workspace: plan.projectWorkspace }, snap);
        if (candidate.notOwned !== null) reason += `; tab ${candidate.notOwned.tab} is not owned: agents ${candidate.notOwned.agents.join(", ")}`;
        const tab = candidate.tab;
        if (tab !== undefined) {
          report({ kind: "tab", id: tab.id });
          if (tab.pane !== null) report({ kind: "pane", id: tab.pane });
        }
        if (candidate.notOwned === null && snap.agents.some((a) => a.name === plan.agentName)) report({ kind: "agent", name: plan.agentName });
      }
      return { kind: "failed", reason, ids };
    };
    const startTimeout = String(this.options.startTimeoutMs ?? 90_000);

    // Codex: the session opens in the worktree the core created and
    // prepared (Spec 2.5, revision 0.15).
    if (kind === "codex" || kind === "agy") {
      const created = this.create(["tab", "create", "--workspace", plan.projectWorkspace.id, "--cwd", plan.worktreePath, "--label", plan.label, "--no-focus", ...(kind === "agy" ? (preparation.data["tabEnv"] as string[]).flatMap((pair) => ["--env", pair]) : [])]);
      if (!created.ok) return failed(created.reason);
      const session = reportSession(created.result);
      if (session.pane === null) return failed(`herdr tab create: ${session.reason}`);
      const pane = session.pane;
      const started = await this.startAgent(plan.agentName, ["agent", "start", plan.agentName, "--kind", kind, "--pane", pane, "--timeout", startTimeout, "--", ...this.modelArgs(plan, preparation)]);
      if (started.kind === "failed") return failed(started.reason);
      report({ kind: "agent", name: plan.agentName });
      return { kind: started.kind, ids };
    }

    // Claude Code: the session opens at the project root and Claude Code
    // enters the worktree through the WorktreeCreate hook, which only prints
    // its path.
    const settings = preparation.data["settings"];
    const worktreeName = preparation.data["worktreeName"];
    if (typeof settings !== "string" || typeof worktreeName !== "string") return { kind: "failed", reason: "Claude Code preparation is missing settings or a worktree name", ids };
    if (/[\n\r]/.test(plan.worktreePath) || /[\n\r]/.test(plan.mainCheckout)) return { kind: "failed", reason: "a path with a line break cannot be used in the WorktreeCreate hook protocol", ids };
    const created = this.create(["tab", "create", "--workspace", plan.projectWorkspace.id, "--cwd", plan.mainCheckout, "--label", plan.label, "--no-focus"]);
    if (!created.ok) return failed(created.reason);
    const session = reportSession(created.result);
    if (session.pane === null) return failed(`herdr tab create: ${session.reason}`);
    const pane = session.pane;
    const started = await this.startAgent(plan.agentName, [
      "agent", "start", plan.agentName, "--kind", kind, "--pane", pane, "--timeout", startTimeout, "--", "--worktree", worktreeName, "--settings", settings, ...this.modelArgs(plan, preparation),
    ]);
    if (started.kind === "failed") return failed(started.reason);

    // Spec 2.5, revision 0.9: the postcondition holds also on a blocked
    // startup, so resume never sends to a worktree nobody checked. At launch
    // a failed read of the agent is one more reason the launch failed.
    report({ kind: "agent", name: plan.agentName });
    const { problems } = await this.postcondition({ ...plan, preparation: preparation.data });
    if (problems.length > 0) return failed(`Claude Code launch postcondition: ${problems.join("; ")}`);
    return { kind: started.kind, ids };
  }

  // Spec 2.5, revision 0.10: the same postcondition as its own operation,
  // which resume runs right before it sends. Codex has none and holds
  // without a call. A failed read of the agent is a backend failure, never a
  // mismatch, so resume refuses it without writing anything.
  async verifyLaunch(check: LaunchCheck): Promise<CheckOutcome> {
    const d = check.preparation;
    if (d["cli"] === "agy") {
      if (typeof d["hooksSha256"] !== "string") return { ok: false, reason: "agy preparation is missing hooksSha256" };
      if (typeof d["settingsSha256"] !== "string") return { ok: false, reason: "agy preparation is missing settingsSha256" };
      const result = checkGuard({
        worktree: check.worktreePath,
        guardDir: d["guardDir"] as string,
        autoApprove: d["autoApprove"] as boolean,
        settingsFile: d["settingsFile"] as string,
        hooksSha256: d["hooksSha256"],
        settingsSha256: d["settingsSha256"],
      });
      return result.ok ? result : { ok: false, reason: `agy ${result.step}: ${result.message}` };
    }
    if (d["cli"] !== "claude" && !(d["cli"] === undefined && typeof d["worktreeName"] === "string")) return { ok: true };
    const { problems, error } = await this.postcondition(check);
    if (error !== null) throw error;
    return problems.length === 0 ? { ok: true } : { ok: false, reason: `Claude Code launch postcondition: ${problems.join("; ")}` };
  }

  // Spec 2.5, revision 0.12: the agent's own foreground cwd is the worktree,
  // the branch exists at the base commit, and the worktree HEAD is that
  // branch at that commit, not another branch nor a detached HEAD. It only
  // reads: herdr agent get, then Git in the project and in the worktree.
  private async postcondition(check: LaunchCheck): Promise<{ problems: string[]; error: BackendError | null }> {
    const { cwd, error } = await this.agentCwd(check.agentName, check.worktreePath);
    const problems: string[] = [];
    if (!sameDir(cwd, check.worktreePath)) problems.push(`agent cwd ${cwd ?? "unknown"} is not the worktree ${check.worktreePath}${error === null ? "" : ` (${error.command}: ${error.detail})`}`);
    const branch = git(check.mainCheckout, ["rev-parse", "--verify", "--quiet", `refs/heads/${check.branch}`], this.env);
    if (branch.code !== 0) problems.push(`branch ${check.branch} does not exist`);
    else if (branch.stdout !== check.baseCommit) problems.push(`branch ${check.branch} points to ${branch.stdout}, instead of base commit ${check.baseCommit}`);
    if (!existsSync(check.worktreePath)) {
      problems.push(`worktree ${check.worktreePath} does not exist`);
    } else {
      const head = git(check.mainCheckout, ["-C", check.worktreePath, "symbolic-ref", "--quiet", "HEAD"], this.env);
      if (head.code !== 0) problems.push(`worktree HEAD is detached instead of on branch ${check.branch}`);
      else if (head.stdout !== `refs/heads/${check.branch}`) problems.push(`worktree HEAD is at ${head.stdout} instead of refs/heads/${check.branch}`);
      const at = git(check.mainCheckout, ["-C", check.worktreePath, "rev-parse", "--verify", "--quiet", "HEAD"], this.env);
      if (at.code !== 0) problems.push("worktree HEAD has no commit");
      else if (at.stdout !== check.baseCommit) problems.push(`worktree HEAD points to ${at.stdout}, instead of base commit ${check.baseCommit}`);
    }
    return { problems, error };
  }

  // The agent's foreground cwd, read a few times while Claude Code moves into
  // the worktree, with the herdr error of the last read, if it failed, so
  // the failure names the command and the error (Spec 2.3, H13).
  private async agentCwd(name: string, expected: string): Promise<{ cwd: string | null; error: BackendError | null }> {
    const deadline = Date.now() + (this.options.postconditionWaitMs ?? 3_000);
    for (;;) {
      let cwd: string | null = null;
      let error: BackendError | null = null;
      try {
        const got = this.herdr.run(["agent", "get", name]);
        // Only an answer about this agent tells where it is: another
        // agent's cwd, or an empty one, never satisfies the postcondition.
        if (!got.ok) error = new BackendError("herdr agent get", `${got.code}: ${got.message}`);
        else if (text(got.result, "agent", "name") !== name) error = new BackendError("herdr agent get", "response is missing this agent's name");
        else {
          cwd = ident(got.result, "agent", "foreground_cwd");
          if (cwd === null) error = new BackendError("herdr agent get", "response is missing agent.foreground_cwd");
        }
      } catch (e) {
        if (!(e instanceof BackendError)) throw e;
        error = e;
      }
      if (sameDir(cwd, expected) || Date.now() >= deadline) return { cwd, error };
      await Bun.sleep(200);
    }
  }

  // Spec 2.5: confirmed is sent; an agent blocked before receiving is
  // not-ready. Anything else, including a stall, a timeout or a success
  // without the agent's state, may or may not have delivered: it is a
  // BackendError, which the core records as request_sent unknown with the
  // detail.
  async send(agentName: string, requestText: string): Promise<SendOutcome> {
    const timeout = String(this.options.promptTimeoutMs ?? 30_000);
    // Every diagnosis below is built from herdr's answer and passes through
    // redact as a whole, whatever field the request could have come back in.
    const fail = (detail: string): never => {
      throw new BackendError("herdr agent prompt", redact(detail, requestText));
    };
    let reply;
    try {
      reply = this.herdr.run(["agent", "prompt", agentName, requestText, "--wait", "--until", "working", "--until", "blocked", "--timeout", timeout]);
    } catch (error) {
      return fail(error instanceof BackendError ? error.detail : String(error));
    }
    if (reply.ok) {
      const state = text(reply.result, "agent", "agent_status");
      const name = text(reply.result, "agent", "name");
      if (name !== agentName) return fail(`confirmation is for another agent (${name ?? "no name"})`);
      if (state !== null && AGENT_STATUS.has(state as SnapshotAgentStatus) && state !== "unknown") return "sent";
      return fail(`confirmation is missing agent state (${state ?? "absent"})`);
    }
    if (reply.code === "agent_not_ready" || reply.code === "agent_blocked") return "not-ready";
    return fail(`${reply.code}: ${reply.message}`);
  }

  // herdr 0.9.0 confirms a close with result.type "ok". Any other success is
  // not a close; a tab that is already gone is.
  async closeTab(tabId: string): Promise<void> {
    const reply = this.herdr.run(["tab", "close", tabId]);
    if (reply.ok) {
      if (text(reply.result, "type") === "ok") return;
      throw new BackendError("herdr tab close", `Close confirmation has no type ok (${text(reply.result, "type") ?? "absent"})`);
    }
    if (reply.code !== "tab_not_found") throw new BackendError("herdr tab close", `${reply.code}: ${reply.message}`);
  }
}
