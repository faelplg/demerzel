import { isAbsolute } from "node:path";
import type { Env } from "../core/env.ts";

const STATUS_COMMANDS = {
  claude: ["claude", "auth", "status", "--json"],
  codex: ["codex", "login", "status"],
} as const;

// The subprocess output can include credentials. Only the interpreted
// status leaves this module, including when execution or parsing fails.
export function loginStatus(cli: keyof typeof STATUS_COMMANDS, env: Env): boolean | null {
  // Login is global. Resolve relative PATH entries from the probe's cwd.
  const home = env["HOME"];
  const cwd = home && isAbsolute(home) ? home : "/";
  const executable = Bun.which(cli, { PATH: env["PATH"] ?? "", cwd });
  if (executable === null) return null;
  const user = env["USER"];
  try {
    const run = Bun.spawnSync([executable, ...STATUS_COMMANDS[cli].slice(1)], {
      cwd,
      env: {
        HOME: home, PATH: env["PATH"], LC_ALL: "C",
        ...(cli === "claude" && typeof user === "string" && user !== "" ? { USER: user } : {}),
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5_000,
      killSignal: "SIGKILL",
      maxBuffer: 64 * 1024,
    });
    if (run.signalCode != null || run.exitedDueToTimeout || run.exitedDueToMaxBuffer || (run.exitCode !== 0 && run.exitCode !== 1)) return null;
    if (cli === "claude") {
      const loggedIn: unknown = JSON.parse(run.stdout.toString())?.loggedIn;
      if (loggedIn === false) return false;
      return loggedIn === true && run.exitCode === 0 ? true : null;
    }
    const lines = [run.stdout, run.stderr].flatMap((stream) => stream.toString().trim().split(/\r?\n/));
    const yes = lines.some((line) => /^Logged in using (?:ChatGPT|an API key)(?:$|[ (:-])/.test(line));
    const no = lines.includes("Not logged in");
    if (yes && !no && run.exitCode === 0) return true;
    return no && !yes ? false : null;
  } catch {
    return null;
  }
}
