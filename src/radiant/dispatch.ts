import type { Backend } from "../core/backend.ts";
import { refuse, type Outcome } from "../core/commands/common.ts";
import type { Config } from "../core/config.ts";
import type { Env } from "../core/env.ts";
import { git } from "../core/git.ts";
import type { Task } from "../core/types.ts";
import { readCatalog, type LaunchFacts } from "./catalog.ts";
import { parseRadiantConfig, radiantConfigNext } from "./config.ts";
import { projectPath, readBaseMap } from "./project.ts";
import { route } from "./route.ts";
import { checkProject, checkRouting, checkUnits, type Failure } from "./validators.ts";

// Spec 3: turns a unit of a Radiant Task Contract into a core task. Every
// check here only reads Git objects of the base commit, the Radiant checkout
// and the user's files, so it runs before the core's dispatch and without the
// project lock (Spec 4). Each refusal exits 2 with no effect, and the run
// stops at the first one: the gate, `units` and `routing` run at most once.

export type DispatchRequest = { unitId: string; rule: string | null; base: string | null; humanApproved: boolean };
export type Prepared = { ok: true; task: Task; backend: Backend } | { ok: false; outcome: Outcome };

const C = "dispatch";
const UNIT_ID = /^(TC-\d{4})\.[1-9]\d*$/;

function stop(failure: Failure): Prepared {
  return { ok: false, outcome: refuse(C, failure.code, failure.message, failure.next, failure.hold ?? false) };
}

export function prepareDispatch(request: DispatchRequest, ctx: { cwd: string; env: Env; backendFactory: (facts: LaunchFacts) => Backend; config: Config }): Prepared {
  const { env } = ctx;

  // Spec 3, item 1: the root of the caller checkout.
  const top = git(ctx.cwd, ["rev-parse", "--show-toplevel"], env);
  if (top.code !== 0) return stop({ code: "not-a-project", message: `${ctx.cwd} is not in a Git repository`, next: "Run the command inside the project checkout." });
  const project = top.stdout;

  // Spec 2.4, the radiant block.
  const radiant = parseRadiantConfig(ctx.config.radiant);
  if (!radiant.ok) {
    const next = radiantConfigNext(radiant.code);
    return stop({ code: radiant.code, message: radiant.message, next });
  }
  const { root, branchPrefix } = radiant.config;

  // The unit ID carries the contract prefix (Spec 3, item 4).
  const id = UNIT_ID.exec(request.unitId);
  if (id === null) return stop({ code: "unit-not-found", message: `${request.unitId} is not a unit ID in TC-NNNN.N format`, next: "Pass the ID of a unit from the radiant-units block." });
  const prefix = id[1] ?? "";

  // Spec 3, item 2: the pin gate, on the caller checkout.
  const gate = checkProject(root, project, env);
  if (!gate.ok) return stop(gate.failure);
  const pin = gate.pin;

  // Spec 3, item 3: the base, resolved to a commit once.
  let baseRef = request.base;
  if (baseRef === null) {
    const branch = git(project, ["symbolic-ref", "--quiet", "--short", "HEAD"], env);
    baseRef = branch.code === 0 ? branch.stdout : null;
  }
  const resolved = git(project, ["rev-parse", "--verify", "--quiet", `${baseRef ?? "HEAD"}^{commit}`], env);
  if (resolved.code !== 0) return stop({ code: "task-invalid", message: `base does not resolve to a commit: ${baseRef ?? "HEAD"}`, next: "Pass a base that resolves to a commit." });
  const commit = resolved.stdout;
  baseRef ??= commit;

  // The map of the base commit must carry the pin the gate validated.
  const mapped = readBaseMap(project, commit, pin, env);
  if (!mapped.ok) return stop(mapped.failure);
  const baseMap = mapped.map;

  // Spec 3, item 4: exactly one TC-NNNN-*.md in `contracts` of the base map,
  // read from the base commit, never from the working tree.
  const notFound = (why: string): Prepared => stop({ code: "contract-not-found", message: why, next: "Check the contracts directory and the contract at the base commit." });
  const dir = projectPath(baseMap["contracts"]);
  if (dir === null) return notFound(`.radiant.json at base commit ${commit} does not have contracts as a relative path inside the repository`);
  const listed = git(project, ["ls-tree", "-z", "--full-tree", commit, "--", dir === "" ? "." : `${dir}/`], env);
  // The literal glob TC-NNNN-*.md, whose `*` also matches nothing.
  const pattern = new RegExp(`^${prefix}-.*\\.md$`);
  const matches = listed.code !== 0 ? [] : listed.stdout.split("\0").filter(Boolean).flatMap((row) => {
    const [meta, path] = row.split("\t");
    const name = path?.split("/").at(-1) ?? "";
    return meta?.split(" ")[1] === "blob" && path !== undefined && pattern.test(name) ? [path] : [];
  });
  if (matches.length !== 1) return notFound(`${matches.length === 0 ? "no" : `${matches.length}`} ${prefix}-*.md in ${dir === "" ? "." : dir} at base commit ${commit}; there must be exactly one`);
  const contract = matches[0] ?? "";
  const text = git(project, ["show", `${commit}:${contract}`], env);
  if (text.code !== 0) return notFound(`${contract} could not be read from base commit ${commit}`);

  // Spec 3, item 5: units and rules, from the Radiant checkout.
  const units = checkUnits(root, project, { text: `${text.stdout}\n`, path: contract, commit }, env);
  if (!units.ok) return stop(units.failure);
  const unit = units.units.find((u) => u.id === request.unitId);
  if (unit === undefined) return stop({ code: "unit-not-found", message: `${request.unitId} is not in the radiant-units block of ${contract} at base commit ${commit}`, next: "Check the unit ID in the contract at the base commit." });
  const rules = checkRouting(root, project, env);
  if (!rules.ok) return stop(rules.failure);
  const ruleId = request.rule ?? "default";
  const rule = request.rule === null ? { id: "default", use: rules.rules.default, approval: null } : rules.rules.rules.find((r) => r.id === request.rule);
  if (rule === undefined) return stop({ code: "routing-invalid", message: `routing.json has no rule ${ruleId}`, next: "Choose a rule that exists in routing.json, or dispatch without --rule to use default." });

  // Spec 3, item 6.
  const catalog = readCatalog(root, rule.use.map((c) => c.harness));
  if (!catalog.ok) return stop(catalog.failure);
  const backend = ctx.backendFactory(catalog.catalog.facts);
  const chosen = route({
    candidates: rule.use,
    unit,
    roleDefault: catalog.catalog.roles.get(unit.role) ?? null,
    order: catalog.catalog.order,
    adapters: catalog.catalog.adapters,
    supports: (harness) => backend.harnessSupport(harness),
  });
  if (!chosen.ok) {
    return stop({
      code: "no-viable-candidate",
      message: `no viable candidate in rule ${ruleId} for ${unit.id}: ${chosen.reasons.join("; ")}`,
      next: chosen.hold ? "HOLD: only the capability was insufficient; Demerzel does not downgrade. Decide the capability or rule." : "Choose another rule or adjust the candidates in routing.json.",
      hold: chosen.hold,
    });
  }

  if (rule.approval === "human" && !request.humanApproved) {
    return stop({ code: "approval-required", message: `rule ${ruleId} requires human approval`, next: "Once a human has approved, dispatch again with --human-approved." });
  }

  // Spec 3, item 7: the return must be ignored by Git in the caller checkout.
  const returnPath = `.radiant/reports/${unit.id}.md`;
  const ignored = git(project, ["check-ignore", "--quiet", "--", returnPath], env);
  if (ignored.code !== 0) {
    return stop({ code: "reports-not-ignored", message: `${returnPath} is not ignored by Git in ${project}${ignored.code === 1 ? "" : `: ${ignored.stderr}`}`, next: "Ignore .radiant/ in the project's .gitignore." });
  }

  // Spec 3, items 8 and 9, and 2.1.
  const task: Task = {
    id: unit.id,
    harness: chosen.harness,
    model: chosen.model,
    branch: `${branchPrefix}${unit.id}`,
    base: commit,
    writes: unit.writes,
    dependsOn: unit.dependsOn,
    request: {
      role: unit.role,
      pointers: [
        { label: "radiant-root", path: root },
        { label: "radiant-revision", ref: pin },
        { label: "contract", path: contract },
      ],
    },
    returnPath,
    provenance: { radiant_revision: pin, radiant_root: root, contract, rule: ruleId, base_ref: baseRef },
  };
  if (chosen.effort !== null) task.effort = chosen.effort;
  if (rule.approval === "human") task.approval = "human";
  return { ok: true, task, backend };
}
