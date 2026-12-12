type CommandResult = { code: number; stdout: string; stderr: string };
type StopIO = { run: (argv: string[]) => CommandResult; pause: () => Promise<void> };

// Only the isolated session created by the caller is stopped. Retrying the
// session-scoped CLI avoids signalling a stale PID or an unrelated daemon.
export async function stopIsolatedServer(
  herdr: string,
  session: string,
  env: Record<string, string>,
  io: StopIO = {
    run: (argv) => {
      const p = Bun.spawnSync(argv, { env, stdout: "pipe", stderr: "pipe", timeout: 5000 });
      return { code: p.exitCode, stdout: p.stdout.toString().trim(), stderr: p.stderr.toString().trim() };
    },
    pause: () => Bun.sleep(100),
  },
) {
  if (!/^dz-(?:smoke|test)-[a-f0-9]+$/.test(session)) throw new Error("Expected an isolated test session");
  const serverCommand = new RegExp(`^\\s*(\\d+)\\s+(.+?)\\s+--session\\s+${session}\\s+server(?:\\s+--.*)?\\s*$`);
  const attempts: CommandResult[] = [];
  let pids: number[] = [];
  let inspectionError: string | null = null;
  const command = (argv: string[]): CommandResult => {
    try { return io.run(argv); }
    catch (error) { return { code: -1, stdout: "", stderr: String(error) }; }
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    attempts.push(command([herdr, "--session", session, "server", "stop"]));
    // The CLI can exit before the detached daemon finishes shutting down.
    for (let poll = 0; poll < 10; poll++) {
      await io.pause();
      const ps = command(["ps", "-axww", "-o", "pid=", "-o", "command="]);
      if (ps.code !== 0) {
        inspectionError = `Cannot verify session ${session}: ${ps.stderr || ps.stdout || `ps exit ${ps.code}`}`;
        break;
      }
      inspectionError = null;
      pids = ps.stdout.split("\n").flatMap((line) => {
        const match = serverCommand.exec(line);
        if (!match) return [];
        const executable = match[2]!.trim();
        // Match the actual server argv, never a shell/agent mentioning it,
        // a different session with the same prefix, or the owner's server.
        // Preserve executable spaces without adopting a wrapper followed by
        // another absolute path as a single executable.
        return (executable === herdr || (!/\s+\//.test(executable) && executable.split("/").at(-1) === "herdr"))
          ? [Number(match[1])] : [];
      });
      if (pids.length === 0) return { session, stopped: true, survivingSession: null, pids, attempts, inspectionError };
    }
  }
  return { session, stopped: false, survivingSession: session, pids, attempts, inspectionError };
}
