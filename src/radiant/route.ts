import type { Candidate } from "./validators.ts";

// Spec 3, item 6, as a pure function over rules, adapters and roles already
// read. The orchestrator chose the rule; this only walks its candidates.

export type Adapter = { models: Record<string, string>; provides: string[] };

export type RouteInput = {
  candidates: Candidate[];
  unit: { capability: string | null; requires: string[] };
  // The role's default capability in agents.json, or null.
  roleDefault: string | null;
  // agents.json "capabilities", from the highest to the lowest.
  order: string[];
  adapters: ReadonlyMap<string, Adapter>;
  supports: (harness: string) => { ok: true } | { ok: false; reason: string };
};

export type Route =
  | { ok: true; harness: string; model: string; effort: string | null; capability: string; floor: string }
  | { ok: false; hold: boolean; reasons: string[] };

export function route(input: RouteInput): Route {
  // The floor is resolved before any candidate is looked at.
  const floor = input.unit.capability ?? input.roleDefault;
  if (floor === null || !input.order.includes(floor)) {
    return { ok: false, hold: false, reasons: [`the unit has no known capability or role default (${floor ?? "none"})`] };
  }
  const rank = (capability: string): number => input.order.indexOf(capability);
  const reasons: string[] = [];
  let onlyCapability = false;
  for (const candidate of input.candidates) {
    const name = candidate.harness;
    const support = input.supports(name);
    if (!support.ok) {
      reasons.push(support.reason);
      continue;
    }
    const adapter = input.adapters.get(name);
    if (adapter === undefined) {
      reasons.push(`${name}: no Radiant adapter`);
      continue;
    }
    const missing = input.unit.requires.filter((term) => !adapter.provides.includes(term));
    if (missing.length > 0) {
      reasons.push(`${name}: provides.json does not cover ${missing.join(", ")}`);
      continue;
    }
    const capability = candidate.capability ?? floor;
    // A candidate below the floor, in agents.json order, is never viable:
    // no downgrade (Spec 3, item 6).
    if (rank(capability) === -1 || rank(capability) > rank(floor)) {
      reasons.push(`${name}: capability ${capability} is below the floor ${floor}`);
      onlyCapability = true;
      continue;
    }
    const model = adapter.models[capability];
    if (model === undefined) {
      reasons.push(`${name}: capabilities.json has no model for ${capability}`);
      continue;
    }
    return { ok: true, harness: name, model, effort: candidate.effort, capability, floor };
  }
  return { ok: false, hold: onlyCapability, reasons };
}
