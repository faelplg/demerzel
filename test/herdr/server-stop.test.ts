import { expect, test } from "bun:test";
import { stopIsolatedServer } from "./helpers/server-stop.ts";

const session = "dz-smoke-123abc";
const executable = "/fake/herdr";
const alive = ` 42 ${executable} --session ${session} server\n`;
const neighbors = ` 43 /fake/herdr --session lab server\n 44 /fake/herdr --session ${session}-other server\n 45 /fake/herdr --session ${session} agent wait unit\n 46 /bin/echo ${executable} --session ${session} server\n`;

function fake(stopCode: number, livesAfterStops: number, path = executable) {
  let stops = 0;
  const calls: string[][] = [];
  return {
    calls,
    io: {
      pause: async () => {},
      run: (argv: string[]) => {
        calls.push(argv);
        if (argv[0] === path) {
          stops++;
          return { code: stopCode, stdout: stopCode === 0 ? "stopped" : "", stderr: stopCode === 0 ? "" : "stop failed" };
        }
        return { code: 0, stdout: (neighbors + (stops <= livesAfterStops ? alive : "")).replaceAll(executable, path), stderr: "" };
      },
    },
  };
}

for (const code of [1, 0]) {
  test(`reports the surviving session after stop exits ${code}; fails if process verification is removed`, async () => {
    const f = fake(code, Infinity);
    const result = await stopIsolatedServer(executable, session, {}, f.io);
    expect(result.stopped).toBe(false);
    expect(result.survivingSession).toBe(session);
    expect(result.pids).toEqual([42]);
    expect(result.attempts.map((a) => a.code)).toEqual([code, code]);
    expect(result.attempts[0]).toEqual({ code, stdout: code === 0 ? "stopped" : "", stderr: code === 0 ? "" : "stop failed" });
    expect(f.calls.filter((c) => c[0] === executable)).toEqual(Array(2).fill([executable, "--session", session, "server", "stop"]));
    expect(JSON.stringify(result)).toContain(session);
  });
}

test("normal stop reports no survivor and ignores neighbors; fails if stop is not verified or matching is broad", async () => {
  const f = fake(0, 0);
  const result = await stopIsolatedServer(executable, session, {}, f.io);
  expect(result.stopped).toBe(true);
  expect(result.survivingSession).toBeNull();
  expect(result.pids).toEqual([]);
  expect(result.attempts).toHaveLength(1);
  expect(f.calls.some((c) => c[0] === "ps")).toBe(true);
});

test("recognizes the daemon's resolved executable path; fails if matching requires the launcher symlink", async () => {
  const f = fake(0, Infinity);
  const run = f.io.run;
  f.io.run = (argv) => {
    const result = run(argv);
    return argv[0] === "ps" ? { ...result, stdout: result.stdout.replaceAll(executable, "/Cellar/herdr/0.9.5/bin/herdr") } : result;
  };
  const result = await stopIsolatedServer(executable, session, {}, f.io);
  expect(result.stopped).toBe(false);
  expect(result.survivingSession).toBe(session);
  expect(result.pids).toEqual([42]);
});

for (const survives of [true, false]) {
  test(`executable path with spaces ${survives ? "reports a survivor" : "reports a stopped server"}; fails if ps splits the executable or matches neighbors`, async () => {
    const path = "/Users/Some Name/bin/herdr";
    const f = fake(0, survives ? Infinity : 0, path);
    const result = await stopIsolatedServer(path, session, {}, f.io);
    expect(result.stopped).toBe(!survives);
    expect(result.survivingSession).toBe(survives ? session : null);
    expect(result.pids).toEqual(survives ? [42] : []);
    expect(f.calls.filter((argv) => argv[0] === path)).toEqual(Array(survives ? 2 : 1).fill([path, "--session", session, "server", "stop"]));
  });
}

test("retries a stop that leaves the daemon alive; fails if retry or final verification is omitted", async () => {
  const f = fake(1, 1);
  const result = await stopIsolatedServer(executable, session, {}, f.io);
  expect(result.stopped).toBe(true);
  expect(result.survivingSession).toBeNull();
  expect(result.attempts).toHaveLength(2);
  expect(f.calls.at(-1)?.[0]).toBe("ps");
});

test("failed process inspection reports an unconfirmed session; fails if ps failure means stopped", async () => {
  const f = fake(0, 0);
  const run = f.io.run;
  f.io.run = (argv) => argv[0] === "ps" ? { code: 1, stdout: "", stderr: "ps denied" } : run(argv);
  const result = await stopIsolatedServer(executable, session, {}, f.io);
  expect(result.stopped).toBe(false);
  expect(result.survivingSession).toBe(session);
  expect(result.inspectionError).toContain("ps denied");
});

test("rejects owner and arbitrary sessions before any command; fails if lab can be stopped", async () => {
  const f = fake(0, 0);
  for (const name of ["lab", "owner", "dz-test", "dz-smoke-123abc other"]) {
    await expect(stopIsolatedServer(executable, name, {}, f.io)).rejects.toThrow("isolated test session");
  }
  expect(f.calls).toEqual([]);
});
