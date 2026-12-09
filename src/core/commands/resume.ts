import { BackendError, type CheckOutcome } from "../backend.ts";
import { entry } from "../registry.ts";
import type { ProjectLock } from "../lock.ts";
import { agentState, backendErrorDetail, backendUnavailable, done, isLock, isOutcome, isProbe, isSnapshot, lock, notFound, open, planRecovery, reachBackend, readSnapshot, refuse, snapshotAfterEffect, taskLock, transition, view, viewAfterEffect, wrongLifecycle, type Context, type Outcome, type Recovery } from "./common.ts";

const C = "resume";

// Spec 4: sends the recorded initial request of a `launched` task whose
// startup was blocked. The text is not built again. Revision 0.10: right
// before sending, the launch is checked again (Spec 2.5), because the task
// may have reached `launched` through a recovery that does not check, and
// the worktree may have changed while the human freed the startup.
export async function resume(id: string, ctx: Context): Promise<Outcome> {
  const session = open(C, ctx);
  if (isOutcome(session)) return session;
  const { project, registry } = session;
  const held = await lock(C, ctx, registry);
  if (!isLock(held)) return held;
  let own: ProjectLock | null = null;
  let recovery: Recovery | null = null;
  try {
    if (registry.read(id) === null) return notFound(C, id);
    // Spec 2.3, revision 0.15: the target's task lock, without waiting,
    // before any check of the matrix; the task is read after it.
    const mine = taskLock(C, registry, id);
    if (isOutcome(mine)) return mine;
    own = mine;
    const probe = await reachBackend(C, ctx.backend);
    if (!isProbe(probe)) return probe;
    const snapshot = await readSnapshot(C, ctx.backend);
    if (!isSnapshot(snapshot)) return snapshot;
    recovery = planRecovery(registry, snapshot, project, ctx.env, ctx.trace, new Set([id]));
    const record = recovery.records.find((r) => r.id === id);
    if (record === undefined) return notFound(C, id);
    if (record.lifecycle !== "launched") return wrongLifecycle(C, record, "launched");
    if (record.request_sent !== false) {
      return refuse(C, "request-already-sent", `the request for task ${id} has already been sent or may have been sent (request_sent: ${String(record.request_sent)})`, "Check the agent's tab; Demerzel does not resend.");
    }
    const agent = agentState(record, snapshot);
    if (agent === "lost") return refuse(C, "task-lost", `the agent for task ${id} is not in the backend`, "Close the task; Demerzel never relaunches on its own.");
    if (agent === "blocked") {
      recovery.publish();
      return done(C, 1, [view(record, snapshot)]);
    }

    // The check only reads, so a backend failure here is a refusal without
    // effect: nothing is written, not even the recovery of other tasks.
    let check: CheckOutcome;
    try {
      check = await ctx.backend.verifyLaunch({
        agentName: record.agent_name,
        harness: record.harness,
        preparation: record.preparation,
        branch: record.branch,
        baseCommit: record.base.commit,
        worktreePath: record.worktree,
        mainCheckout: project.mainCheckout,
      });
    } catch (error) {
      if (error instanceof BackendError) return backendUnavailable(C, error);
      throw error;
    }
    recovery.publish();
    if (!check.ok) {
      transition(registry, record, "launch-failed", { by: C, reason: check.reason }, ctx.trace);
      const v = view(record, snapshot);
      v.backend_error = check.reason;
      return done(C, 1, [v]);
    }

    // Until the outcome is known the request may have arrived: an
    // interruption here must never let a later resume send it again.
    record.send_started_at = new Date().toISOString();
    record.request_sent = "unknown";
    record.history.push(entry("send-started", { by: C }));
    registry.write(record);
    ctx.trace?.("wrote:send-started");
    let sent;
    let failure: string | null = null;
    try {
      sent = await ctx.backend.send(record.agent_name, record.request_text);
    } catch (error) {
      sent = "unknown" as const;
      failure = backendErrorDetail(error);
    }
    record.request_sent = sent === "sent" ? true : sent === "not-ready" ? false : "unknown";
    transition(registry, record, "launched", { by: C, request_sent: record.request_sent, ...(failure === null ? {} : { backend_error: failure }) }, ctx.trace);
    const after = await snapshotAfterEffect(ctx.backend);
    return done(C, record.request_sent === true && after.error === null ? 0 : 1, [viewAfterEffect(record, after, failure)]);
  } finally {
    recovery?.release();
    own?.release();
    held.release();
  }
}
