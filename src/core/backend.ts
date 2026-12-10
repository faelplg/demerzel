import type { BackendIds, Created, ProjectWorkspace } from "./types.ts";

// The Demerzel's own backend surface (Spec 1 and 2.5). The herdr backend
// implements it in increment 4; the core only sees these shapes.

export type Probe = {
  running: boolean;
  compatible: boolean;
  versionOk: boolean;
  version: string | null;
  minimum: string;
  // What the backend said when it is not usable, for the refusal message.
  detail: string | null;
};

// Spec 2.3, revision 0.9: a backend failure in the middle of a command, such
// as a transport error or an answer that is not what the backend promises.
// It carries the backend command that failed and a summary of its error,
// never the request text.
export class BackendError extends Error {
  constructor(
    readonly command: string,
    readonly detail: string,
  ) {
    super(`${command}: ${detail}`);
    this.name = "BackendError";
  }
}

export type SnapshotAgentStatus = "working" | "blocked" | "idle" | "done" | "unknown";

export type Snapshot = {
  agents: Array<{ name: string; status: SnapshotAgentStatus; pane: string; tab: string | null }>;
  workspaces: Array<{ id: string; label: string }>;
  tabs: Array<{ id: string; workspace: string; label: string; pane: string | null }>;
};

export type WorkspaceLookup =
  | { ok: true; workspace: ProjectWorkspace }
  | { ok: false; code: "project-workspace-missing" | "project-workspace-ambiguous"; message: string; next: string };

export type LaunchPlan = {
  projectWorkspace: ProjectWorkspace;
  taskId: string;
  agentName: string;
  label: string;
  harness: string;
  model: string;
  effort: string | null;
  branch: string;
  baseCommit: string;
  worktreePath: string;
  mainCheckout: string;
  role: string;
  logDir: string;
};

// What the backend decides before any effect, so the core can record it in
// `recorded`: the effort it will apply or omit, and launch data such as the
// Claude Code WorktreeCreate hook.
export type Preparation = {
  effort: { applied: string | null; omittedReason: string | null };
  data: Record<string, unknown>;
};

export type LaunchOutcome =
  | { kind: "ready"; ids: BackendIds }
  | { kind: "blocked"; ids: BackendIds }
  | { kind: "failed"; reason: string; ids: BackendIds };

export type SendOutcome = "sent" | "not-ready" | "unknown";

// Spec 2.5, revision 0.10: what the launch check compares, taken from the
// plan at launch and from the record at resume.
export type LaunchCheck = Pick<LaunchPlan, "agentName" | "harness" | "branch" | "baseCommit" | "worktreePath" | "mainCheckout"> & { preparation: Record<string, unknown> };

// The check only reads. A backend failure while reading is a BackendError,
// never a mismatch, so resume can refuse it without effect.
export type CheckOutcome = { ok: true } | { ok: false; reason: string };

export interface Backend {
  harnessSupport(harness: string): CheckOutcome;
  probe(): Promise<Probe>;
  snapshot(): Promise<Snapshot>;
  resolveWorkspace(mainCheckout: string, snapshot: Snapshot): WorkspaceLookup;
  prepare(plan: LaunchPlan): Preparation;
  // Each resource is reported through onCreated as soon as it exists; the
  // core records it before the backend moves on. Since Spec 0.15 the core
  // creates the branch and the worktree before launch, so a backend only
  // opens the session and starts the agent.
  // onPreparation persists newly learned fields before returning. A refusal
  // throws and propagates out of launch before the backend's next effect.
  launch(plan: LaunchPlan, preparation: Preparation, onCreated: (resource: Created) => void, onPreparation?: (patch: Record<string, unknown>) => void): Promise<LaunchOutcome>;
  // The launch postcondition of Spec 2.5, used by launch after agent start
  // and by resume right before it sends.
  verifyLaunch(check: LaunchCheck): Promise<CheckOutcome>;
  send(agentName: string, text: string): Promise<SendOutcome>;
  closeTab(tabId: string): Promise<void>;
}
