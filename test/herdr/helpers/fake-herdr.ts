// A fake `herdr` executable for the backend tests. It records each call in
// FAKE_HERDR_LOG and answers like herdr 0.9.0: JSON on stdout on success,
// JSON on stderr with exit 1 on error (shapes captured from the real herdr).
// State and behavior live in FAKE_HERDR_STATE. `worktree create` and the
// Claude Code WorktreeCreate hook run for real, the hook through /bin/sh, so
// branches and the shell quoting are proven against Git and a shell.
import { appendFileSync, existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from "node:fs";

type Agent = { name: string; kind: string; status: string; pane: string; workspace: string; tab: string; cwd: string; hookCwd?: string };
type Workspace = { id: string; label: string };
type Tab = { id: string; workspace: string; label: string; tab: string; pane: string; cwd: string };
type Script = {
  running: boolean;
  version: string;
  snapshot: "ok" | "garbage" | "no-lists" | "fail-once-with-workspace" | "agent-without-pane" | "agent-without-status" | "workspace-without-id" | "extra-pane-first" | "extra-tab-first" | "renamed-split" | "renamed-lower-tab";
  start: Record<string, "ready" | "not_ready" | "error" | "ok-empty" | "garbage" | "started-garbage">;
  hook: "run" | "skip" | "wrong-path" | "then-drop-branch" | "then-move-branch";
  cwd: "worktree" | "root";
  prompt: "ok" | "agent_blocked" | "agent_not_ready" | "agent_prompt_stalled" | "ok-no-status" | "result-exit-1" | "echo-garbage" | "other-agent" | "error-echo" | "echo-code" | "echo-name" | "echo-status";
  statusAfterPrompt: string;
  extraAgents: Array<{ name?: string; agent_status: string; pane_id: string }>;
  paneBusy: number;
  closeFails: boolean;
  closeAnswer: "ok" | "empty";
  statusExit: number;
  // A relation of the snapshot broken on purpose, applied to the first
  // workspace, tab, pane and agent.
  relation: "none" | "pane-without-workspace" | "pane-without-tab" | "tab-without-id" | "tab-of-missing-workspace" | "pane-in-other-workspace" | "duplicate-pane" | "duplicate-tab" | "duplicate-workspace" | "duplicate-agent" | "agent-tab-mismatch" | "agent-workspace-mismatch" | "workspace-without-label" | "tab-without-number" | "tab-without-label";
  statusAnswer: "ok" | "garbage";
  agentGet: "ok" | "error" | "empty" | "no-cwd" | "empty-cwd" | "other-agent";
  createAnswer: "ok" | "garbage-after" | "empty-noop" | "empty-workspace-id" | "no-tab" | "no-pane" | "other-workspace-id" | "no-workspace-object" | "no-tab-workspace" | "other-tab-id";
  extraWorkspaces: Array<{ workspace_id: string; label: string }>;
};
type State = { next: number; workspaces: Workspace[]; tabs: Tab[]; agents: Agent[]; script: Script; snapshotFailed?: boolean };

const statePath = process.env["FAKE_HERDR_STATE"] ?? "";
const logPath = process.env["FAKE_HERDR_LOG"] ?? "";
const argv = process.argv.slice(2);
appendFileSync(logPath, `${JSON.stringify(argv)}\n`);

const state: State = JSON.parse(readFileSync(statePath, "utf8")) as State;
function save(): void {
  const tmp = `${statePath}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(state));
  renameSync(tmp, statePath);
}
function ok(result: Record<string, unknown>, id: string): never {
  process.stdout.write(`${JSON.stringify({ id, result })}\n`);
  process.exit(0);
}
function fail(code: string, message: string, id: string): never {
  process.stderr.write(`${JSON.stringify({ error: { code, message }, id })}\n`);
  process.exit(1);
}
function opt(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  return i === -1 ? null : (args[i + 1] ?? null);
}

let args = argv;
if (args[0] === "--session") args = args.slice(2);
const [group, verb, ...rest] = args;
const s = state.script;

function sessionResult(w: Tab): Record<string, unknown> {
  return {
    type: "tab_created",
    tab: { tab_id: w.id, workspace_id: w.workspace, label: w.label, number: 1 },
    root_pane: { pane_id: w.pane, tab_id: w.id, workspace_id: w.workspace, cwd: w.cwd },
  };
}

if (group === "status") {
  if (s.statusAnswer === "garbage") {
    process.stdout.write("this is not JSON\n");
    process.exit(0);
  }
  process.stdout.write(`${JSON.stringify({ client: { version: "0.9.0" }, server: { running: s.running, compatible: s.running, version: s.running ? s.version : null, session: "fake" } })}\n`);
  // A failed status run that still prints a usable answer.
  process.exit(s.statusExit);
}
if (!s.running) fail("server_not_running", "server not running", `cli:${group}:${verb}`);

if (group === "api" && verb === "snapshot") {
  if (s.snapshot === "garbage") {
    process.stdout.write("this is not JSON\n");
    process.exit(0);
  }
  // The server drops on the first snapshot after a workspace exists, as in
  // the reconciliation right after a creation whose answer was lost.
  if (s.snapshot === "fail-once-with-workspace" && state.tabs.some((t) => t.id !== "w1:t0") && state.snapshotFailed !== true) {
    state.snapshotFailed = true;
    save();
    fail("server_not_running", "connection lost", "cli:api:snapshot");
  }
  // A named agent or a workspace missing a field the core relies on.
  const broken = s.snapshot;
  const agentFields = (a: Agent): Record<string, unknown> => {
    const out: Record<string, unknown> = { name: a.name, agent: a.kind, agent_status: a.status, pane_id: a.pane, tab_id: a.tab, workspace_id: a.workspace, foreground_cwd: a.cwd };
    if (broken === "agent-without-pane") out["pane_id"] = null;
    if (broken === "agent-without-status") delete out["agent_status"];
    return out;
  };
  if (s.snapshot === "no-lists") ok({ type: "snapshot", snapshot: { agents: [] } }, "cli:api:snapshot");
  const snapshot = {
        agents: [
          ...state.agents.map(agentFields),
          ...s.extraAgents,
        ],
        // renamed-split: a human renamed the workspace and split its pane.
        workspaces: [...state.workspaces.map((w, i) => (broken === "workspace-without-id" ? { label: w.label, number: i + 1 } : { workspace_id: w.id, label: broken === "renamed-split" || broken === "renamed-lower-tab" ? "nome dado pelo humano" : w.label, number: i + 1 })), ...s.extraWorkspaces],
        // extra-tab-first lists a second tab, with its own pane, before the
        // first one; extra-pane-first lists a split pane before the root pane
        // of the same tab. Neither order says which pane is the root.
        tabs: state.tabs.flatMap((w) => [
          ...(broken === "extra-tab-first" ? [{ tab_id: `${w.id}:extra`, workspace_id: w.workspace, number: 2, label: "2" }] : []),
          // renamed-lower-tab: renamed, plus a tab numbered before the first.
          ...(broken === "renamed-lower-tab" ? [{ tab_id: `${w.id}:lower`, workspace_id: w.workspace, number: 0, label: "0" }] : []),
          { tab_id: w.id, workspace_id: w.workspace, number: 1, label: w.label },
        ]),
        panes: state.tabs.flatMap((w) => [
          ...(broken === "extra-tab-first" ? [{ pane_id: `${w.id}:p9`, tab_id: `${w.id}:extra`, workspace_id: w.workspace }] : []),
          ...(broken === "renamed-lower-tab" ? [{ pane_id: `${w.id}:p0`, tab_id: `${w.id}:lower`, workspace_id: w.workspace }] : []),
          ...(broken === "extra-pane-first" || broken === "renamed-split" ? [{ pane_id: w.id === "w1:t1" ? "w1:p2" : `${w.id}:p2`, tab_id: w.tab, workspace_id: w.workspace }] : []),
          { pane_id: w.pane, tab_id: w.tab, workspace_id: w.workspace },
        ]),
  } as { agents: Record<string, unknown>[]; workspaces: Record<string, unknown>[]; tabs: Record<string, unknown>[]; panes: Record<string, unknown>[] };
  const [a0, w0, t0, p0] = [snapshot.agents[0], snapshot.workspaces[0], snapshot.tabs[0], snapshot.panes[0]];
  const r = s.relation;
  if (r === "tab-without-label" && t0) delete t0["label"];
  if (r === "pane-without-workspace" && p0) delete p0["workspace_id"];
  if (r === "pane-without-tab" && p0) delete p0["tab_id"];
  if (r === "tab-without-id" && t0) delete t0["tab_id"];
  if (r === "tab-of-missing-workspace" && t0) t0["workspace_id"] = "w-ausente";
  if (r === "pane-in-other-workspace" && p0) p0["workspace_id"] = "w-outro";
  if (r === "duplicate-pane" && p0) snapshot.panes.push({ ...p0 });
  if (r === "duplicate-tab" && t0) snapshot.tabs.push({ ...t0 });
  if (r === "duplicate-workspace" && w0) snapshot.workspaces.push({ ...w0 });
  if (r === "duplicate-agent" && a0) snapshot.agents.unshift({ ...a0, agent_status: "idle" });
  if (r === "agent-tab-mismatch" && a0) a0["tab_id"] = "w-outro:t1";
  if (r === "agent-workspace-mismatch" && a0) a0["workspace_id"] = "w-outro";
  if (r === "workspace-without-label" && w0) delete w0["label"];
  if (r === "tab-without-number" && t0) delete t0["number"];
  ok({ type: "snapshot", snapshot }, "cli:api:snapshot");
}

// A creation whose answer is lost after the effect, or a success that
// created nothing: the real state and the answer disagree on purpose.
function answerCreate(result: Record<string, unknown>, id: string): never {
  // Partial confirmations: the tab, or the root pane with its tab, left out.
  if (s.createAnswer === "no-tab") {
    delete result["tab"];
    delete (result["root_pane"] as Record<string, unknown>)["tab_id"];
    ok(result, id);
  }
  // A contradictory answer: the workspace ID of the first workspace, while
  // the tab and the root pane are the new one's.
  if (s.createAnswer === "other-workspace-id") {
    (result["tab"] as Record<string, unknown>)["workspace_id"] = "w-other";
    ok(result, id);
  }
  if (s.createAnswer === "other-tab-id") {
    (result["tab"] as Record<string, unknown>)["tab_id"] = "w-outro:t1";
    ok(result, id);
  }
  if (s.createAnswer === "no-tab-workspace") {
    delete (result["tab"] as Record<string, unknown>)["workspace_id"];
    ok(result, id);
  }
  if (s.createAnswer === "no-workspace-object") {
    delete result["workspace"];
    ok(result, id);
  }
  if (s.createAnswer === "no-pane") {
    delete result["root_pane"];
    ok(result, id);
  }
  if (s.createAnswer === "empty-workspace-id") {
    (result["tab"] as Record<string, unknown>)["workspace_id"] = "";
    ok(result, id);
  }
  if (s.createAnswer === "garbage-after") {
    process.stdout.write("this is not JSON\n");
    process.exit(0);
  }
  ok(result, id);
}

// Since Spec 0.15 the core creates every worktree; `herdr worktree create`
// is not served, so a backend that calls it again fails as unknown_command.

if (group === "tab" && verb === "create") {
  if (s.createAnswer === "empty-noop") ok({}, "cli:tab:create");
  const workspace = opt(rest, "--workspace") ?? "";
  if (!state.workspaces.some((w) => w.id === workspace)) fail("workspace_not_found", "workspace not found", "cli:tab:create");
  const n = state.next++;
  const id = `w1:t${n}`;
  const tab: Tab = { id, tab: id, workspace, label: opt(rest, "--label") ?? "", cwd: opt(rest, "--cwd") ?? "", pane: `w1:p${n}` };
  const observe = process.env["FAKE_HERDR_OBSERVE_LOG"];
  if (observe) {
    const regular = (file: string) => { try { return lstatSync(file).isFile(); } catch { return false; } };
    const env = rest.flatMap((arg, i) => arg === "--env" ? [rest[i + 1]] : []);
    const recordFile = process.env["FAKE_HERDR_RECORD"];
    const record = recordFile && existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, "utf8")) : null;
    const settings = record?.preparation?.settingsFile ?? process.env["FAKE_HERDR_SETTINGS_FILE"] ?? "";
    const clientHome = process.env["HOME"];
    const serverHome = process.env["FAKE_HERDR_SERVER_HOME"] ?? clientHome;
    const tabHome = env.find((pair) => pair?.startsWith("HOME="))?.slice("HOME=".length) ?? serverHome;
    appendFileSync(observe, JSON.stringify({ env, clientHome, serverHome, tabHome, hooks: regular(`${tab.cwd}/.agents/hooks.json`), state: regular(`${tab.cwd}/.agents/tecbot-guard.json`), settings: regular(settings), hooksSha256: record?.preparation?.hooksSha256 ?? null, settingsSha256: record?.preparation?.settingsSha256 ?? null }) + "\n");
  }
  state.tabs.push(tab);
  save();
  answerCreate(sessionResult(tab), "cli:tab:create");
}

if (group === "tab" && verb === "close") {
  const id = rest[0] ?? "";
  const tab = state.tabs.find((t) => t.id === id);
  if (tab === undefined) fail("tab_not_found", `tab ${id} not found`, "cli:tab:close");
  if (s.closeFails) fail("close_failed", `tab ${id} could not be closed`, "cli:tab:close");
  if (s.closeAnswer === "empty") ok({}, "cli:tab:close");
  state.tabs = state.tabs.filter((t) => t.id !== id);
  state.agents = state.agents.filter((a) => a.tab !== id);
  if (!state.tabs.some((t) => t.workspace === tab.workspace)) state.workspaces = state.workspaces.filter((w) => w.id !== tab.workspace);
  save();
  ok({ type: "ok" }, "cli:tab:close");
}

if (group === "agent" && verb === "start") {
  const name = rest[0] ?? "";
  const kind = opt(rest, "--kind") ?? "";
  const pane = opt(rest, "--pane") ?? "";
  const w = state.tabs.find((x) => x.pane === pane);
  if (w === undefined) fail("pane_not_found", `pane ${pane} not found`, "cli:agent:start");
  if (s.paneBusy > 0) {
    s.paneBusy--;
    save();
    fail("agent_pane_busy", `agent target pane ${pane} is not an available shell`, "cli:agent:start");
  }
  const agentArgs = rest.slice(rest.indexOf("--") + 1);
  let cwd = w.cwd;
  let hookCwd: string | undefined;
  const settings = opt(agentArgs, "--settings");
  if (kind === "claude" && settings !== null && s.hook !== "skip") {
    // Claude Code runs the WorktreeCreate hook command through a shell and
    // takes the printed path as the session directory.
    const command = (JSON.parse(settings) as { hooks: { WorktreeCreate: Array<{ hooks: Array<{ command: string }> }> } }).hooks.WorktreeCreate[0]?.hooks[0]?.command ?? "";
    const r = Bun.spawnSync(["/bin/sh", "-c", command], { cwd: w.cwd, env: process.env, stdout: "pipe", stderr: "pipe" });
    const printed = r.stdout.toString().trim();
    if (r.exitCode === 0) cwd = s.hook === "wrong-path" ? w.cwd : printed;
    if (r.exitCode === 0) hookCwd = printed;
    // The session stays in the worktree, but its branch is gone or moved
    // off the base commit, so only the Git check can catch it.
    if (r.exitCode === 0 && (s.hook === "then-drop-branch" || s.hook === "then-move-branch")) {
      const git = (dir: string, ...a: string[]) => Bun.spawnSync(["git", "-C", dir, "-c", "user.name=fake", "-c", "user.email=fake@example.invalid", ...a], { env: process.env, stdout: "pipe", stderr: "pipe" });
      const branch = git(printed, "rev-parse", "--abbrev-ref", "HEAD").stdout.toString().trim();
      if (s.hook === "then-move-branch") git(printed, "commit", "-q", "--allow-empty", "-m", "fora da base");
      else {
        git(printed, "checkout", "-q", "--detach");
        git(w.cwd, "branch", "-q", "-D", branch);
      }
    }
  }
  if (s.cwd === "root") cwd = w.cwd;
  const outcome = s.start[kind] ?? "ready";
  if (outcome === "error") fail("agent_start_failed", "agent exited during startup", "cli:agent:start");
  // Controlled bad answers, with nothing started.
  if (outcome === "ok-empty") ok({}, "cli:agent:start");
  if (outcome === "garbage") {
    process.stdout.write("this is not JSON\n");
    process.exit(0);
  }
  state.agents.push({ name, kind, status: outcome === "not_ready" ? "blocked" : "idle", pane, workspace: w.workspace, tab: w.id, cwd, ...(hookCwd === undefined ? {} : { hookCwd }) });
  save();
  if (outcome === "started-garbage") {
    process.stdout.write("this is not JSON\n");
    process.exit(0);
  }
  if (outcome === "not_ready") fail("agent_not_ready", `agent ${name} is blocked during startup and is not ready for prompts`, "cli:agent:start");
  ok({ agent: { name, agent: kind, agent_status: "idle", pane_id: pane, cwd: w.cwd, foreground_cwd: cwd, interactive_ready: true } }, "cli:agent:start");
}

if (group === "agent" && verb === "get") {
  if (s.agentGet === "error") fail("agent_not_found", "agent query failed", "cli:agent:get");
  if (s.agentGet === "empty") ok({}, "cli:agent:get");
  const a = state.agents.find((x) => x.name === rest[0]);
  if (a === undefined) fail("agent_not_found", `agent target ${rest[0]} not found`, "cli:agent:get");
  // Answers that do not say where this agent is: no cwd, an empty one, or
  // another agent's, placed in the worktree the caller expects.
  if (s.agentGet === "no-cwd") ok({ agent: { name: a.name, agent: a.kind, agent_status: a.status, pane_id: a.pane } }, "cli:agent:get");
  if (s.agentGet === "empty-cwd") ok({ agent: { name: a.name, agent: a.kind, agent_status: a.status, pane_id: a.pane, foreground_cwd: "" } }, "cli:agent:get");
  if (s.agentGet === "other-agent") ok({ agent: { name: "outro-dono", agent: a.kind, agent_status: "idle", pane_id: "w9:p9", foreground_cwd: a.hookCwd ?? a.cwd } }, "cli:agent:get");
  ok({ agent: { name: a.name, agent: a.kind, agent_status: a.status, pane_id: a.pane, foreground_cwd: a.cwd } }, "cli:agent:get");
}

if (group === "agent" && verb === "prompt") {
  const a = state.agents.find((x) => x.name === rest[0]);
  if (a === undefined) fail("agent_not_found", `agent target ${rest[0]} not found`, "cli:agent:prompt");
  if (a.status === "blocked") fail("agent_blocked", `agent ${a.name} is blocked and requires interactive input`, "cli:agent:prompt");
  if (s.prompt === "ok-no-status") ok({ agent: { name: a.name } }, "cli:agent:prompt");
  if (s.prompt === "other-agent") ok({ agent: { name: "dz-other-agent", agent_status: "working" } }, "cli:agent:prompt");
  if (s.prompt === "error-echo") fail("prompt_failed", `could not send: ${rest[1] ?? ""}`, "cli:agent:prompt");
  if (s.prompt === "echo-code") fail(rest[1] ?? "", "failed", "cli:agent:prompt");
  if (s.prompt === "echo-name") ok({ agent: { name: rest[1] ?? "", agent_status: "working" } }, "cli:agent:prompt");
  if (s.prompt === "echo-status") ok({ agent: { name: a.name, agent_status: rest[1] ?? "" } }, "cli:agent:prompt");
  if (s.prompt === "result-exit-1") {
    process.stdout.write(`${JSON.stringify({ id: "cli:agent:prompt", result: { agent: { name: a.name, agent_status: "working" } } })}\n`);
    process.exit(1);
  }
  if (s.prompt === "echo-garbage") {
    // An interposed process that echoes its arguments, request included.
    process.stdout.write(`${rest.join(" ")}\n`);
    process.exit(1);
  }
  if (s.prompt !== "ok") fail(s.prompt, `fake ${s.prompt}`, "cli:agent:prompt");
  a.status = s.statusAfterPrompt;
  save();
  ok({ agent: { name: a.name, agent_status: a.status, pane_id: a.pane } }, "cli:agent:prompt");
}

fail("unknown_command", `fake herdr has no ${group} ${verb}`, "cli:unknown");
