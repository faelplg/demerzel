import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HerdrBackend } from "../../src/herdr/backend.ts";
import { git } from "../../src/core/git.ts";
import type { LaunchPlan } from "../../src/core/backend.ts";
import { sandbox, type Sandbox } from "../core/helpers/sandbox.ts";
import { installFakeHerdr } from "./helpers/fake.ts";

let sb: Sandbox;
beforeEach(() => { sb = sandbox(); });
afterEach(() => sb.cleanup());
async function launch(role: string) {
  const fake = installFakeHerdr(sb.root, { ...sb.env, FAKE_HERDR_OBSERVE_LOG: join(sb.root, "observe"), FAKE_HERDR_SETTINGS_FILE: join(sb.root, "logs/agy-settings.json") });
  const guard = join(sb.root, "guard");
  mkdirSync(guard, { recursive: true });
  writeFileSync(join(guard, "agy-guard.py"), "#!/bin/sh\nexit 0\n");
  chmodSync(join(guard, "agy-guard.py"), 0o755);
  writeFileSync(join(guard, "hooks.json"), '{"hooks":{}}\n');
  const root = process.env["DEMERZEL_RADIANT_ROOT"];
  if (!root) throw new Error("Set DEMERZEL_RADIANT_ROOT to the clean pinned Radiant checkout.");
  const adapter = JSON.parse(readFileSync(join(root, "adapters/agy/provides.json"), "utf8"));
  const agents = JSON.parse(readFileSync(join(root, "skills/radiant-delegation/agents.json"), "utf8"));
  const facts = { harnesses: new Map([["agy", { cli: adapter.cli, efforts: adapter.efforts }]]), access: new Map<string, "read" | "write">(agents.agents.map((a: { name: string; access: "read" | "write" }) => [a.name, a.access])) };
  const backend = new HerdrBackend(fake.env, { session: null, launch: { agy: { guard_dir: guard } } }, facts);
  const base = git(sb.repo, ["rev-parse", "HEAD"], sb.env).stdout;
  const worktree = join(sb.root, "worktree");
  expect(git(sb.repo, ["worktree", "add", "-b", "agy-test", worktree, base], sb.env).code).toBe(0);
  const plan: LaunchPlan = { projectWorkspace: { id: "w1", label: "project", source: "directory" }, taskId: "TC-0099.1", agentName: "dz-0123456789abcdef", label: "TC-0099.1 dz-0123456789abcdef", harness: "agy", model: "test-model", effort: null, branch: "agy-test", baseCommit: base, worktreePath: worktree, mainCheckout: sb.repo, role, logDir: join(sb.root, "logs") };
  const preparation = backend.prepare(plan);
  const patches: unknown[] = [];
  const outcome = await backend.launch(plan, preparation, () => {}, (patch) => { patches.push(patch); Object.assign(preparation.data, patch); });
  if (outcome.kind === "failed") console.error(`Launch refusal: ${outcome.reason}`);
  return { outcome, fake, preparation, patches, worktree };
}
// Protects AC-agy-2. Fails if tab creation precedes settings or guard
// preparation, or if the write launch passes unexpected agent arguments.
test("AC-agy-2 launches agy with settings and guard before the tab", async () => {
  const r = await launch("radiant-dev");
  expect(r.outcome.kind).toBe("ready");
  const calls = r.fake.calls();
  const tabCreated = calls.findIndex((c) => c[0] === "tab" && c[1] === "create");
  const agentStarted = calls.findIndex((c) => c[0] === "agent" && c[1] === "start");
  expect(tabCreated).toBeGreaterThanOrEqual(0);
  expect(agentStarted).toBeGreaterThanOrEqual(0);
  expect(tabCreated).toBeLessThan(agentStarted);
  const start = calls.find((c) => c[0] === "agent" && c[1] === "start")!;
  expect(start.slice(start.indexOf("--") + 1)).toEqual(["--settings", r.preparation.data["settingsFile"] as string, "--model", "test-model"]);
  expect(r.patches).toHaveLength(1);
  expect(JSON.parse(readFileSync(join(sb.root, "observe"), "utf8"))).toMatchObject({ hooks: true, state: true, settings: true });
  expect(readFileSync(join(r.worktree, ".agents/hooks.json"), "utf8")).toBe('{"hooks":{}}\n');
});
// Protects AC-agy-4. Fails if the read launch omits plan mode or passes
// any other arguments beyond its settings file, plan mode and model.
test("AC-agy-4 read roles receive exactly --mode plan", async () => {
  const r = await launch("radiant-grill");
  expect(r.outcome.kind).toBe("ready");
  const start = r.fake.calls().find((c) => c[0] === "agent" && c[1] === "start")!;
  const separator = start.indexOf("--");
  expect(separator).toBeGreaterThanOrEqual(0);
  expect(start.slice(separator + 1)).toEqual([
    "--settings", r.preparation.data["settingsFile"] as string, "--mode", "plan", "--model", "test-model",
  ]);
});
