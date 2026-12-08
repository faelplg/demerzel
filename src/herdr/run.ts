import type { Env } from "../core/env.ts";
import { BackendError } from "../core/backend.ts";

// The single place where the Demerzel calls the herdr executable. Arguments
// go as a list, never through a shell, and every call carries --session when
// one is configured (Spec 2.4).

export type HerdrReply =
  | { ok: true; result: Record<string, unknown> }
  | { ok: false; code: string; message: string };

export class Herdr {
  constructor(
    private env: Env,
    private session: string | null,
  ) {}

  args(args: readonly string[]): string[] {
    return this.session === null ? [...args] : ["--session", this.session, ...args];
  }

  // Runs the herdr executable and returns its exit code and output, or
  // throws BackendError when it cannot run. Every herdr call goes through
  // here; `run` and the probe only read the output differently.
  exec(args: readonly string[]): { exitCode: number | null; stdout: string; stderr: string } {
    let proc;
    try {
      proc = Bun.spawnSync(["herdr", ...this.args(args)], { env: { ...this.env }, stdout: "pipe", stderr: "pipe" });
    } catch (error) {
      throw new BackendError(`herdr ${args.slice(0, 2).join(" ")}`, `could not run herdr: ${error instanceof Error ? error.message : String(error)}`);
    }
    return { exitCode: proc.exitCode, stdout: proc.stdout.toString().trim(), stderr: proc.stderr.toString().trim() };
  }

  // Runs one herdr command and reads its JSON answer. A herdr error answer
  // comes back as a value; a missing executable, an answer that is not JSON
  // or one without `result` or `error` is a BackendError.
  run(args: readonly string[]): HerdrReply {
    const command = `herdr ${args.slice(0, 2).join(" ")}`;
    const proc = this.exec(args);
    // herdr 0.9.0 answers on stdout on success and on stderr on error.
    const { stdout, stderr } = proc;
    const body = stdout !== "" ? stdout : stderr;
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      // The raw body is never quoted: it could carry an argument of the call,
      // such as the request text.
      throw new BackendError(command, `response is not JSON (exit ${proc.exitCode ?? "?"}, ${body.length} characters)`);
    }
    if (typeof data === "object" && data !== null) {
      const answer = data as Record<string, unknown>;
      const error = answer["error"];
      if (typeof error === "object" && error !== null) {
        const e = error as Record<string, unknown>;
        return { ok: false, code: String(e["code"] ?? "unknown"), message: String(e["message"] ?? "") };
      }
      const result = answer["result"];
      if (typeof result === "object" && result !== null) {
        // herdr 0.9.0 exits 0 on success; a result with another exit code is
        // not a confirmation.
        if (proc.exitCode !== 0) return { ok: false, code: "unexpected_exit", message: `response contains result with exit code ${proc.exitCode ?? "?"}` };
        return { ok: true, result: result as Record<string, unknown> };
      }
    }
    throw new BackendError(command, "JSON response has neither `result` nor `error`");
  }
}

export function field(value: unknown, ...path: string[]): unknown {
  let current = value;
  for (const key of path) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export function text(value: unknown, ...path: string[]): string | null {
  const v = field(value, ...path);
  return typeof v === "string" ? v : null;
}

// An identifier the herdr gave: a non-empty string, or null. An empty ID is
// never a resource the Demerzel can address later.
export function ident(value: unknown, ...path: string[]): string | null {
  const v = text(value, ...path);
  return v === null || v === "" ? null : v;
}
