import { collect, close, dispatch, resume, status, wait, type Envelope } from "../core/index.ts";
import { loadConfig } from "../core/config.ts";
import type { Env } from "../core/env.ts";
import { HerdrBackend } from "../herdr/backend.ts";
import { parseHerdrConfig } from "../herdr/config.ts";
import { prepareDispatch, units, unitsRefusal, type UnitsEnvelope } from "../radiant/index.ts";
import { parse, UNITS_HELP, USAGE } from "./args.ts";
import { doctor, type DoctorEnvelope } from "./doctor.ts";
import { formatText } from "./text.ts";

export type CliOutcome = { code: 0 | 1 | 2; stdout: string; stderr: string };

function refusalEnvelope(command: string, code: string, message: string, next: string): Envelope {
  return { ok: false, command, tasks: [], refusal: { code, message, next, hold: false } };
}

function render(code: 0 | 1 | 2, envelope: Envelope | UnitsEnvelope | DoctorEnvelope, json: boolean): CliOutcome {
  if (envelope.command === "units" && !("units" in envelope)) envelope = unitsRefusal(envelope);
  if (envelope.command === "doctor" && !("checks" in envelope)) envelope = { ...envelope, checks: [] };
  if (json) return { code, stdout: `${JSON.stringify(envelope)}\n`, stderr: "" };
  return { code, ...formatText(envelope) };
}

// The commands over the core and the herdr backend; dispatch goes through
// the Radiant integration first, whose refusals run before the core's and
// without the project lock (Spec 4).
export async function runCommand(argv: readonly string[], env: Env, cwd: string): Promise<CliOutcome> {
  if (argv.length === 2 && argv[0] === "units" && argv[1] === "--help") return { code: 0, stdout: `${UNITS_HELP}\n`, stderr: "" };
  const parsed = parse(argv);
  if (!parsed.ok) {
    const envelope = refusalEnvelope(parsed.command, "usage-invalid", parsed.message, `Usage:\n${USAGE}`);
    return render(2, envelope, parsed.json);
  }
  const p = parsed.parsed;
  const invalidHerdr = (message: string) => render(2, refusalEnvelope(p.command, "config-invalid", message, "Fix the herdr block of the Demerzel configuration and run again."), p.json);
  if (p.command === "doctor") {
    // Doctor retains its diagnostic behavior for existing configuration errors,
    // but launch-block refusals apply to every command before any probe.
    let config: ReturnType<typeof loadConfig> | null = null;
    try { config = loadConfig(env); } catch { /* Doctor diagnoses the unavailable config directory. */ }
    if (config?.ok && config.config.herdr !== null && Object.hasOwn(config.config.herdr, "launch")) {
      const launch = parseHerdrConfig({ launch: config.config.herdr["launch"] });
      if (!launch.ok) return invalidHerdr(launch.message);
    }
    const outcome = await doctor(cwd, env);
    return render(outcome.code, outcome.envelope, p.json);
  }
  const config = loadConfig(env);
  if (!config.ok) return render(2, refusalEnvelope(p.command, "config-invalid", config.message, "Fix the Demerzel configuration and run again."), p.json);
  const herdr = parseHerdrConfig(config.config.herdr);
  if (!herdr.ok) return invalidHerdr(herdr.message);
  if (p.command === "dispatch") {
    const prepared = prepareDispatch({ unitId: p.unitId, rule: p.rule, base: p.base, humanApproved: p.humanApproved }, { cwd, env, backendFactory: (facts) => new HerdrBackend(env, herdr.config, facts), config: config.config });
    const outcome = prepared.ok ? await dispatch({ task: prepared.task, humanApproved: p.humanApproved }, { cwd, env, backend: prepared.backend }) : prepared.outcome;
    return render(outcome.code, outcome.envelope, p.json);
  }
  const ctx = { cwd, env, backend: new HerdrBackend(env, herdr.config, { harnesses: new Map(), access: new Map() }) };

  let outcome;
  switch (p.command) {
    case "units":
      outcome = await units(p.contract, ctx);
      break;
    case "resume":
      outcome = await resume(p.id, ctx);
      break;
    case "collect":
      outcome = await collect(p.id, ctx);
      break;
    case "status":
      outcome = await status({ ids: p.ids, all: p.all }, ctx);
      break;
    case "wait":
      outcome = await wait({ ids: p.ids, timeoutMs: p.timeoutMs }, ctx);
      break;
    case "close":
      outcome = await close({ id: p.id, discardWorktree: p.discardWorktree }, ctx);
      break;
  }
  return render(outcome.code, outcome.envelope, p.json);
}
