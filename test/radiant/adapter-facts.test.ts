import { afterEach, beforeEach, expect, test } from "bun:test";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readCatalog } from "../../src/radiant/catalog.ts";
import { runCommand } from "../../src/cli/run.ts";
import { sandbox, type Sandbox } from "../core/helpers/sandbox.ts";
import { installFakeHerdr } from "../herdr/helpers/fake.ts";
import { radiantRoot, ready, writeConfig, writeRouting } from "./helpers/fixture.ts";
let sb: Sandbox;
beforeEach(() => { sb = sandbox(); });
afterEach(() => sb.cleanup());
// Protects H1 and M1. Fails if malformed catalog data produces launch defaults.
test.each(["cli absent", "cli whitespace", "efforts absent", "efforts duplicate", "efforts empty item", "access absent", "access invalid"])("rejects malformed %s", (change) => {
  const root = join(sb.root, "catalog");
  const source = radiantRoot();
  for (const rel of ["adapters/codex", "skills/radiant-delegation"]) cpSync(join(source, rel), join(root, rel), { recursive: true });
  const path = join(root, change.startsWith("access") ? "skills/radiant-delegation/agents.json" : "adapters/codex/provides.json");
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (change === "cli absent") delete data.cli;
  if (change === "cli whitespace") data.cli = "bad cli";
  if (change === "efforts absent") delete data.efforts;
  if (change === "efforts duplicate") data.efforts = ["custom", "custom"];
  if (change === "efforts empty item") data.efforts = [""];
  if (change === "access absent") delete data.agents[0].access;
  if (change === "access invalid") data.agents[0].access = "other";
  writeFileSync(path, JSON.stringify(data));
  expect(readCatalog(root, ["codex"])).toMatchObject({ ok: false, failure: { code: "validator-failed" } });
});
// Protects AC-agy-1, H2 and M2. Fails if either agy adapter cannot dispatch
// through the CLI with launch facts and role access from Radiant.
test.each(["agy", "agy-claude"])("CLI dispatch routes %s with guard preparation", async (harness) => {
  ready(sb, radiantRoot());
  const guard = join(sb.root, "guard"); mkdirSync(guard);
  writeFileSync(join(guard, "agy-guard.py"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  writeFileSync(join(guard, "hooks.json"), '{"hooks":{}}\n');
  writeConfig(sb, { schema: 1, radiant: { root: radiantRoot() }, herdr: { launch: { agy: { guard_dir: guard } } } });
  writeRouting(sb, { schema: 1, rules: [], default: [{ harness }] });
  const fake = installFakeHerdr(sb.root, sb.env);
  const out = await runCommand(["dispatch", "TC-0042.1", "--json"], fake.env, sb.repo);
  expect(out.code).toBe(0);
  expect(JSON.parse(out.stdout).tasks[0]).toMatchObject({ lifecycle: "launched", request_sent: true });
  expect(fake.calls().find((c) => c[0] === "agent" && c[1] === "start")).toContain("agy");
});
// Protects H3. Fails if a missing agy config has effects, loses its diagnostic,
// or prevents a configured fallback from launching.
test("CLI refuses unconfigured agy and selects a configured fallback", async () => {
  ready(sb, radiantRoot());
  writeRouting(sb, { schema: 1, rules: [], default: [{ harness: "agy" }] });
  const fake = installFakeHerdr(sb.root, sb.env);
  const out = await runCommand(["dispatch", "TC-0042.1", "--json"], fake.env, sb.repo);
  expect(out.code).toBe(2);
  expect(JSON.parse(out.stdout).refusal.message).toContain("agy uses cli agy, which needs herdr.launch.agy in the Demerzel configuration");
  expect(fake.calls()).toEqual([]);
  expect(sb.tasksSnapshot()).toEqual({});
  writeRouting(sb, { schema: 1, rules: [], default: [{ harness: "agy" }, { harness: "codex" }] });
  expect((await runCommand(["dispatch", "TC-0042.1", "--json"], fake.env, sb.repo)).code).toBe(0);
});
// Protects C2. Fails if any command touches herdr or the registry before
// rejecting invalid launch config, or echoes an env value in the refusal.
test.each(["status", "dispatch", "doctor", "units", "resume", "close", "collect", "wait"])("%s rejects invalid launch config without effects", async (command) => {
  ready(sb, radiantRoot());
  writeConfig(sb, { schema: 1, radiant: { root: radiantRoot() }, herdr: { launch: { agy: { guard_dir: "relative", env: { TOKEN: "private-value" } } } } });
  const fake = installFakeHerdr(sb.root, sb.env);
  const out = await runCommand([command, ...(["doctor", "units"].includes(command) ? [] : ["TC-0042.1"]), "--json"], fake.env, sb.repo);
  expect(out.code).toBe(2);
  expect(JSON.parse(out.stdout).refusal).toMatchObject({ code: "config-invalid", next: "Fix the herdr block of the Demerzel configuration and run again." });
  expect(out.stdout).not.toContain("private-value"); expect(fake.calls()).toEqual([]); expect(sb.tasksSnapshot()).toEqual({});
});
// Protects #60/H6. Fails if a synthetic adapter cannot launch with a known
// cli, or an unsupported cli is not refused by name.
test.each(["codex", "gemini"])("synthetic adapter with cli %s is dispatched or refused by its facts", async (cli) => {
  const root = join(sb.root, "radiant-copy");
  const run = (cwd: string, args: string[]) => {
    const p = Bun.spawnSync(["git", "-C", cwd, ...args], { env: sb.env as Record<string, string>, stdout: "pipe", stderr: "pipe" });
    expect(p.exitCode).toBe(0); return p.stdout.toString().trim();
  };
  run(sb.root, ["clone", "--shared", radiantRoot(), root]);
  const adapter = join(root, "adapters/codex-next");
  cpSync(join(root, "adapters/codex"), adapter, { recursive: true });
  const path = join(adapter, "provides.json"), facts = JSON.parse(readFileSync(path, "utf8"));
  facts.cli = cli; writeFileSync(path, JSON.stringify(facts));
  run(root, ["add", "adapters/codex-next"]); run(root, ["-c", "commit.gpgsign=false", "commit", "-m", "test: add synthetic adapter"]);
  const pin = run(root, ["rev-parse", "HEAD"]);
  ready(sb, root, { map: { radiant_revision: pin, contracts: "docs/contracts", frame: null, spec: null, plan: null, workflow: null, active_contract: null, engineering_profile: null, adrs: null, verification: null, learning: null } });
  writeRouting(sb, { schema: 1, rules: [], default: [{ harness: "codex-next" }] });
  const fake = installFakeHerdr(sb.root, sb.env);
  const out = await runCommand(["dispatch", "TC-0042.1", "--json"], fake.env, sb.repo);
  expect(out.code).toBe(cli === "codex" ? 0 : 2);
  if (cli === "codex") {
    const start = fake.calls().find((c) => c[0] === "agent" && c[1] === "start")!;
    expect(start.slice(start.indexOf("--kind"), start.indexOf("--kind") + 2)).toEqual(["--kind", "codex"]);
    expect(start).toContain("check_for_update_on_startup=false");
  } else {
    expect(JSON.parse(out.stdout).refusal).toMatchObject({ code: "no-viable-candidate" });
    expect(out.stdout).toContain("codex-next uses cli gemini, which the herdr backend cannot launch");
    expect(fake.calls()).toEqual([]);
  }
});
// Protects H4 and M2-M4. Fails if a read-role launch omits plan mode or
// resume, status or close needs Radiant after dispatch.
test("read-role agy resume, status and close need no Radiant configuration", async () => {
  ready(sb, radiantRoot(), { units: [{ id: "TC-0042.1", role: "radiant-grill" }] });
  const guard = join(sb.root, "guard"); mkdirSync(guard);
  writeFileSync(join(guard, "agy-guard.py"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  writeFileSync(join(guard, "hooks.json"), '{"hooks":{}}\n');
  writeConfig(sb, { schema: 1, radiant: { root: radiantRoot() }, herdr: { launch: { agy: { guard_dir: guard } } } });
  writeRouting(sb, { schema: 1, rules: [], default: [{ harness: "agy" }] });
  const fake = installFakeHerdr(sb.root, sb.env, { start: { agy: "not_ready" } });
  const launched = await runCommand(["dispatch", "TC-0042.1", "--json"], fake.env, sb.repo);
  expect(launched.code).toBe(1);
  const start = fake.calls().find((c) => c[0] === "agent" && c[1] === "start")!;
  expect(start.slice(start.indexOf("--mode"), start.indexOf("--mode") + 2)).toEqual(["--mode", "plan"]);
  const name = fake.state().agents[0]!.name;
  fake.setAgentStatus(name, "idle");
  writeConfig(sb, { schema: 1, herdr: {} });
  expect((await runCommand(["resume", "TC-0042.1", "--json"], fake.env, sb.repo)).code).toBe(0);
  const status = await runCommand(["status", "TC-0042.1", "--json"], fake.env, sb.repo);
  expect(JSON.parse(status.stdout).refusal).toBeNull();
  fake.setAgentStatus(name, "done");
  expect((await runCommand(["close", "TC-0042.1", "--json"], fake.env, sb.repo)).code).toBe(0);
});
