import type { Env } from "../core/env.ts";

// The only Python process boundary: the Radiant validators and the fixed
// doctor version query (Spec 6). Never uses a shell. PYTHONDONTWRITEBYTECODE
// keeps the validators from writing bytecode into the Radiant checkout.

export type PythonRun =
  | { kind: "exited"; code: number; stdout: string; stderr: string }
  | { kind: "signaled"; signal: string }
  | { kind: "missing"; detail: string };

export function runPython(script: string, args: readonly string[], options: { env: Env; cwd: string; stdin?: string }): PythonRun {
  let proc;
  try {
    proc = Bun.spawnSync(["python3", script, ...args], {
      cwd: options.cwd,
      env: { ...options.env, PYTHONDONTWRITEBYTECODE: "1" },
      stdin: options.stdin === undefined ? "ignore" : new TextEncoder().encode(options.stdin),
      stdout: "pipe",
      stderr: "pipe",
    });
  } catch (error) {
    return { kind: "missing", detail: error instanceof Error ? error.message : String(error) };
  }
  if (proc.exitCode === null) return { kind: "signaled", signal: proc.signalCode ?? "desconhecido" };
  return { kind: "exited", code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

type PythonVersion =
  | { kind: "missing" | "unknown" }
  | { kind: "version"; display: string; major: number; minor: number; patch: number; prerelease: boolean };

export function pythonVersion(env: Env): PythonVersion {
  const executable = Bun.which("python3", { PATH: env["PATH"] ?? "", cwd: "/" });
  if (executable === null) return { kind: "missing" };
  try {
    const result = Bun.spawnSync([executable, "--version"], {
      cwd: "/",
      env: { HOME: env["HOME"], PATH: env["PATH"], LC_ALL: "C", PYTHONDONTWRITEBYTECODE: "1" },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5_000,
      killSignal: "SIGKILL",
      maxBuffer: 4096,
    });
    if (result.exitCode === 0 && result.signalCode == null && !result.exitedDueToTimeout && !result.exitedDueToMaxBuffer) {
      for (const stream of [result.stdout, result.stderr]) {
        const match = /^Python (\d+)\.(\d+)\.(\d+)((?:a|b|rc)\d+)?\+?$/.exec(stream.toString().trim());
        if (match !== null) {
          const major = Number(match[1]);
          const minor = Number(match[2]);
          const patch = Number(match[3]);
          if ([major, minor, patch].every(Number.isSafeInteger)) {
            return { kind: "version", display: match[0], major, minor, patch, prerelease: match[4] !== undefined };
          }
        }
      }
    }
  } catch {
    // The executable was present but could not be queried.
  }
  return { kind: "unknown" };
}
