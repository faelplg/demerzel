# Radiant Task Contract - Demerzel - Harness types from the Radiant adapters, and agy

**Contract ID:** `TC-0006`\
**Template version:** `0.4`\
**Contract revision:** 2, 2026-12-07. Revision 1 received the cross-vendor
critique of `agy` in `gemini-4-neon-high`, role `radiant-grill`: verdict
PASS-WITH-CHANGES, with one blocker, two majors, two minors and one nit,
all applied in revision 2 before any Build: the constructor order and the
red-proof test limits (H3, section 11), the `/tmp` shim (sections 3, 11 and
16, output 1), the single-harness agy smoke (output 8), a separate
timeline log and empty `PATH` (section 9, G4, G8), the broadened H5 scan,
`cli` recorded for every launch (G1, P1), three more test updates (output
7), both views (A1), `lstat` of `.agents` and of the settings file (G3) and
the route reason without a doubled prefix (H3). Revision 2 also applies
Tecbot finding T1, checked on the owner's Mac on 2026-12-07: agy 1.5.23
refuses a `--settings` file holding a key it does not know, so Demerzel
passes agy a second, agy-only settings file written by the user's commands
(G1, G3, G6, C1, C3, refinement 6). The critic recommends approving O1 to
O4 as written\
**Project:** `demerzel`\
**Iteration:** Plan 0.16, increment 15 (written by output 1)\
**Status:** `HOLD`, waiting for the owner decisions of section 18,
"Open for the owner", and the owner's approval of this contract\
**Lifecycle:** `proposed` on 2026-12-07 on branch
`feat/60-radiant-harness-adapters`; activation by the orchestrator through
`ACTIVE.md` after approval, as for TC-0003 and TC-0005\
**Owner:** Fael (human); contract authored by an agent (`claude-code`,
model `claude-opus-5-5`); Build by an agent in the `radiant-dev` role,
expected on Codex; orchestrator responsible for the smoke and the
independent critique\
**Risk tier:** `2`. Every `dispatch` changes how it decides what to launch,
for every harness, and the herdr backend gains a launch that runs
user-configured commands in the worktree and passes the user's agy session
settings. A wrong order would let an agy agent run its first command
without the guard hook. No secret, no new dependency and no new egress of
Demerzel's own; test effects stay in temporary repositories, with the fake
backend or the fake herdr, and the herdr scenario on its own isolated server\
**Capability:** `default`\
**Engineering Baseline:** `Radiant Engineering Baseline v0.1`\
**Engineering Profile:** `docs/project/ENGINEERING-PROFILE.md`\
**Radiant reference:** `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d`, the pin
of `.radiant.json`; this contract needs no change in Radiant and no pin bump\
**Build entry commit:** the `main` commit where `ACTIVE.md` starts pointing
to this contract, recorded in the report before the first edit. The red
proof of AC-agy-2 is taken against `5318475`, named by the issue

## 1. Objective

> **The herdr backend holds no harness list. The herdr agent kind and the
> accepted effort levels of every harness come from the pinned Radiant
> adapters (`provides.json`: `cli` and `efforts`), so a harness added to the
> adapters with a `cli` the backend can launch is dispatched after a pin
> bump with no Demerzel change. A unit routed to `agy`, `agy-claude` or
> `agy-orchestrator` is launched in a herdr tab of the project workspace,
> and the agy guard hook is installed in its worktree before the tab opens,
> so before the agent's first command.**

## 2. Why this task exists

**Source plan/spec:**

- [faelplg/demerzel#60](https://github.com/faelplg/demerzel/issues/60):
  no hard-coded harness list; a harness added to the Radiant adapters shows
  up after a pin bump. Scope extension by the owner, 2026-12-07 18:37: agy
  enters through the adapters in this issue, with AC-agy-1 to AC-agy-3.
- [faelplg/demerzel#76](https://github.com/faelplg/demerzel/issues/76):
  launch agy-routed units through the herdr backend; closed by the same PR.
  It blocks [faelplg/demerzel#61](https://github.com/faelplg/demerzel/issues/61),
  which makes Demerzel the dispatch path.
- Radiant at the pin: `docs/routing.md`, "Adapter facts" (`cli` is "also
  the herdr launch kind"; `efforts: []` "means no effort control") and "Note
  for Demerzel" (replace `KIND` and `EFFORT` with `cli` and `efforts`; key
  launch branches on `cli`; refuse a discovered harness without launch
  support by name); `adapters/agy/README.md`, "Launch facts for the
  operator".
- [Spec 0.20](../SPEC.md): 2.4 (configuration), 2.5 (launch table, effort
  rule, postcondition, no permission flags), 3 item 6 (routing), 6
  (security), 7 (verification).
- Use case UC-DMZ-01 (dispatch a unit) and UC-DMZ-06 (resume after a task
  is blocked), in `docs/architecture/model.c4`.

**Hypothesis or risk reduced:**

- Today `src/herdr/backend.ts:16-20` maps only `claude-code` and `codex`.
  dotfiles#31 restored agy routes in `routing.json`, so an agy-routed unit
  fails through Demerzel while it works when the orchestrator drives herdr
  by hand. #61 cannot make Demerzel the dispatch path until this lands.
- The hand launch of agy works only with four steps done in order (session
  settings, guard hook, shim and locale, then the agent). Done by hand,
  any of them can be skipped. In Demerzel the order becomes code, tested
  against the fake herdr.

## 3. Inputs

Read by the contract author on 2026-12-07; the Build re-reads them at the
entry commit.

- Radiant at `ba7011b` (`~/workspaces/github/faelplg/radiant`, clean, HEAD
  at the pin; read only):
  - `adapters/*/provides.json` keys `provides`, `cli`, `efforts`,
    `subagents`, `vendor`. Facts at the pin:

    | Adapter | `cli` | `efforts` | `capabilities.json` |
    | --- | --- | --- | --- |
    | `claude-code` | `claude` | `low, medium, high, xhigh, max` | `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` |
    | `codex` | `codex` | `minimal, low, medium, high, xhigh` | `gpt-6.1-sol`, `gpt-6.1-sol`, `gpt-6-luna` |
    | `agy` | `agy` | `[]` | `gemini-4-neon-high`, `gemini-4-hydrogen-medium`, `gemini-4-hydrogen-low` |
    | `agy-claude` | `agy` | `[]` | `claude-opus-5-5-high`, `claude-sonnet-5-5-medium`, `claude-sonnet-5-5-low` |
    | `agy-orchestrator` | `agy` | `[]` | `gemini-pro-orchestrator-neon` for all three |

    The table is evidence for this contract only; no Demerzel source or
    test may copy it as a list (requirement H5).
  - `validators/adapter_facts.py`: an adapter is a directory of `adapters/`
    holding `README.md`, `capabilities.json` and `provides.json`.
  - `validators/dispatch_formats.py`: `check_dispatch.py routing`, which
    Demerzel already runs, refuses a candidate whose `effort` is not in its
    adapter's `efforts`, so a routed agy candidate never carries an effort.
  - `adapters/agy/README.md`: pass `--model <full ID>`, never `--effort`;
    read-only roles use `--mode plan`; "launch flags belong to the
    operator/backend, not adapter facts".
- Demerzel at `5318475`:
  - `src/herdr/backend.ts`: `KIND` and `EFFORT` (lines 16-20);
    `supportsHarness` (103-105); `prepare` (225-235) builds Claude Code
    hook data keyed on the harness name `claude-code`; `modelArgs` (237-245)
    and `launch` (285-368) branch on `plan.harness === "codex"`;
    `verifyLaunch` (374-379) runs the postcondition only for
    `check.harness === "claude-code"`.
  - `src/radiant/catalog.ts` reads `capabilities.json` and `provides`
    (only the `provides` key) for the rule's candidates; `route.ts` skips a
    candidate when `supports(harness)` is false, with the reason
    `sem suporte no backend`; `dispatch.ts` passes
    `ctx.backend.supportsHarness` to `route`.
  - `src/cli/run.ts` builds one `HerdrBackend(env, herdrConfig)` before any
    command, then `prepareDispatch`, then the core `dispatch`.
  - `src/core/commands/dispatch.ts:27` refuses `task-invalid` when
    `supportsHarness(task.harness)` is false; `resume.ts:50` calls
    `verifyLaunch` with `record.harness`; the backend's `Preparation.data`
    is recorded in `recorded` as `record.preparation`.
  - `src/core/prepare.ts` exports `runPreparation` (argv, no shell, own
    process group, stdin from `/dev/null`, output only to a log, total
    limit); `test/herdr/boundary.test.ts` allows a process only in
    `src/herdr/run.ts`, `src/core/git.ts`, `src/core/prepare.ts` and
    `src/radiant/python.ts`, and forbids `src/herdr/` from naming Radiant.
  - `test/herdr/helpers/fake-herdr.ts` logs every argv to
    `FAKE_HERDR_LOG`, in call order.
- The hand launch of agy on the owner's Mac (read, not run, not modified):
  1. `~/.local/share/tecbot-agy/generate-session-settings.sh <worktree> [outfile]`
     fills `session-settings.template.json` (`agentMode: auto`,
     `trustedWorkspaces` plus the worktree's real path, permission lists,
     `tecbotAutoApproveAllowlist`) into a session-only `--settings` file.
  2. `~/.local/share/tecbot-agy/hooks/install-guard-hook.sh <worktree> [settings]`
     writes `<worktree>/.agents/hooks.json` (pointing at `agy-guard.py`
     outside the worktree) and `<worktree>/.agents/tecbot-guard.json`,
     adds `.agents/` to `<git common dir>/info/exclude`, and refuses when
     `.agents` is tracked or a different `hooks.json` exists. Its README:
     agy 1.5.23 loads hooks only from the workspace `.agents/hooks.json` or
     global config; `--settings` cannot carry them; the step runs "before
     herdr tab create".
  3. `herdr tab create ... --env PATH=/tmp/tecbot-agy/shim:<PATH> --env LC_ALL=C`,
     where the shim directory holds `zsh -> /bin/zsh`, because Seatbelt
     rejects the Nix zsh. Only `/tmp/tecbot-agy/shim` works: Seatbelt
     cannot stat `~/.local/share/tecbot-agy/shim/zsh` (`sandbox-exec`
     denies `file-read-metadata` there), although that directory also
     exists. `/tmp` is cleared on reboot, so the owner recreates it with
     `mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh`
     (critique, major 1).
  4. `herdr agent start <name> --kind agy --pane <p> -- --settings <file>`,
     where `<file>` is not the generator's output: agy 1.5.23 refuses it
     with `Error: --settings: unknown setting "tecbotAutoApproveAllowlist"`
     (Tecbot T1). The generator writes that key and the guard installer
     reads it from the same file, so the hand launch passes agy a second
     copy without the key, such as
     `session-settings-dmz-52-pin.agy.json` beside
     `session-settings-dmz-52-pin.json`; checked by the contract author:
     the two files differ only by that key.
- herdr 0.9.5 on this Mac (`--help` read only): `tab create` takes
  `--env <KEY=VALUE>` ("for the launched process"); `agent start --kind`
  accepts `agy` ("supported agent kind and canonical executable").
- Probe by the contract author, git 2.56.1, in a scratch repository:
  `git worktree remove <worktree>` without `--force` succeeds when the
  worktree holds a `.agents/` directory excluded through
  `<git common dir>/info/exclude`, so `close --discard-worktree` keeps
  working after a guard install.

Do not infer missing inputs that would materially change the solution. A
gap in Spec 0.21, once output 1 writes it, is `HOLD`, not a Build decision.

## 4. Allowed scope

### Paths allowed to change

```text
docs/project/SPEC.md                (output 1 only)
docs/project/PLAN.md                (output 1 only)
src/herdr/
src/radiant/catalog.ts
src/radiant/route.ts
src/radiant/dispatch.ts
src/radiant/index.ts
src/cli/run.ts
src/core/backend.ts                 (output 4 only)
src/core/commands/dispatch.ts       (output 4 only)
src/core/commands/resume.ts         (output 4 only)
src/core/fake-backend.ts            (output 4 only)
src/core/index.ts                   (exports only)
test/herdr/
test/radiant/
test/core/                          (only for the output 4 interface change)
test/cli.test.ts
README.md                           (output 9)
docs/architecture/model.c4          (output 10)
docs/architecture/README.md         (output 10)
docs/architecture/generated/text-alternatives.md  (output 10, regenerated, never by hand)
docs/project/verification/
```

### Paths read-only

Read-only for the Build agent. The orchestrator changes `ACTIVE.md` and this
contract's status and lifecycle lines, outside the Build.

```text
src/cli.ts
src/cli/args.ts
src/cli/text.ts
src/core/prepare.ts
src/core/registry.ts
src/core/lock.ts
src/core/project-config.ts
src/core/config.ts
src/radiant/validators.ts
src/radiant/python.ts
src/radiant/project.ts
src/radiant/units.ts
src/radiant/config.ts
docs/project/FRAME.md
docs/project/ENGINEERING-PROFILE.md
docs/project/contracts/
docs/architecture/tools/
docs/architecture/theme/
.demerzel.json
.radiant.json
package.json
tsconfig.json
bun.lock
.gitignore
.github/
```

### External systems allowed

- `git`, inside temporary folders of the tests, and `git worktree add` of
  `5318475` in a temporary folder for the red proof of output 11.
- The real herdr only through `bun run scenario:herdr`, on the isolated
  `dz-test-*` server the script starts and stops, never in session `lab`.
- A clean checkout of `faelplg/architecture-systems` at the revision in
  `docs/architecture/.architecture-systems.json`, read only, for the
  architecture tools.
- No `claude`, `codex` or `agy`, and none of the owner's Tecbot scripts:
  tests use fake before-tab commands; the smoke with real agy is the
  orchestrator's, with the owner present.

### Network

`ALLOWED FOR` only `npx --yes likec4@1.61.1` fetching that exact package
when it is not already in the npm cache, for the architecture tools of
output 10. `DENIED` for anything else.

### Execution units

A single unit, with no `radiant-units` block. The change moves one port: the
harness facts, the support answer, the recorded launch data and the launch
branches are used together by the Radiant integration, the CLI composition,
the herdr backend, the fake backend and `resume`, and every test layer
asserts on both sides. A split would leave `bun run check` failing between
units.

## 5. Required outputs

1. Spec 0.21 and Plan 0.16, in the Build's first commit and before any
   code, in English:
   - Spec header: revision 0.21, the Build date, one sentence saying harness
     launch facts come from the pinned Radiant adapters and agy-routed units
     launch with their guard, for faelplg/demerzel#60 and #76.
   - Spec 2.4: the `herdr.launch` block in the example and its rules
     (requirements C1 to C4).
   - Spec 2.5: the launch table becomes per `cli` (claude, codex, agy), with
     the agy row of requirement G6; the sentence "Tabela de lançamento, só
     para os dois harnesses com adapter Radiant" and the effort paragraph
     are replaced by requirements H1 to H4 and E1 to E3; a bullet states
     the agy launch order (G0 to G9); the postcondition bullets state the
     per-`cli` rule of P1 to P3; the sentence "O backend nunca passa flags
     de permissão ou de bypass" gains the agy exception of decision O2.
   - Spec 3, item 6: candidate support comes from the backend built with
     the rule's adapter facts (H2, H3), with its English reason.
   - Spec 6: bullets for requirement S1 to S3.
   - Spec 7: a new item 13, "Harness facts from the Radiant adapters and the
     agy launch (faelplg/demerzel#60, #76)", listing the proofs of section
     11.
   - Spec 9: a "Revision 0.21" table with the owner decisions of section 18
     and the refinements approved with this contract, each with its
     discarded alternative.
   - Plan 0.16: header line, "Revision 0.16 gives increment 15 its Spec
     change and its Task Contract", increment 15 at the top of "Próximos"
     linking this contract and #60, #76, and three prerequisite rows, owner,
     before 15: "the Demerzel `config.json` with `herdr.launch.agy`, through
     the dotfiles"; "a settings filter command that writes the agy-only
     settings file (C3)"; and "`/tmp/tecbot-agy/shim/zsh -> /bin/zsh`,
     recreated after every reboot with
     `mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh`".
     Closing the increment in "Feito" is the
     orchestrator's, after `DONE`.
2. The adapter launch facts in the Radiant integration (H1, H2, H6):
   `readCatalog` also reads `cli` and `efforts` of each candidate adapter;
   `prepareDispatch` builds the backend from those facts through a factory
   the CLI passes in, and returns that backend with the task.
3. The table-driven herdr backend and the agy launch (H3 to H5, E1 to E3,
   G0 to G10, P1 to P3): no harness name and no effort level in
   `src/herdr/`; launch branches keyed on `cli`.
4. The port change in `src/core/backend.ts`, the fake backend, `dispatch`
   and `resume` (B1 to B3): `supportsHarness(harness): boolean` becomes
   `harnessSupport(harness): { ok: true } | { ok: false; reason: string }`;
   `LaunchPlan` gains `logDir`, the task's registry log directory
   (`logs/<id>/`, where `prepare.log` already lives); `LaunchCheck` gains
   `preparation`, the backend data recorded in `recorded`.
5. The configuration block `herdr.launch.agy` in `src/herdr/config.ts`
   (C1 to C4).
6. Tests for every requirement of section 7, in `bun run check`, with the
   fake herdr extended to record, at `tab create`, the `--env` pairs and
   whether `<cwd>/.agents/hooks.json` exists as a regular file at that
   moment, and, when `FAKE_TIMELINE_LOG` is set, to append its call to that
   separate timeline log (section 9). `FAKE_HERDR_LOG` keeps its format.
7. Existing tests change only where they call `supportsHarness`, construct
   `HerdrBackend` or `prepareDispatch` with the old signature, assert the
   old Portuguese route or effort reason, compare a whole `LaunchCheck`,
   build a `LaunchCheck` without `preparation`, or need adapter facts. Known
   at revision 2, besides the `supportsHarness` and constructor call sites:
   `test/herdr/backend.test.ts:382` (`"não conferido"` becomes the English
   reason of E1); `test/core/launch-check.test.ts:137-144` (the
   `verifyLaunch` arguments gain `preparation`);
   `test/herdr/launch-check.test.ts:130` (the Codex check passes
   `preparation`). Each change goes in the report with the test name and
   the reason.
8. The herdr scenario (Z1 to Z3), run by the Build. The smoke, run by the
   orchestrator, accepts `DEMERZEL_SMOKE_HARNESSES` with one or more
   harnesses, among them `agy`:
   - it reads the adapter facts and each harness's `light` model from the
     Radiant checkout in `DEMERZEL_RADIANT_ROOT` (the same reader as
     output 2), builds `HerdrBackend` with those facts, and drops the
     hardcoded `MODELS` table;
   - it omits `effort` from the task when the adapter's `efforts` is empty,
     and otherwise keeps `low`, so `parseTask` never sees `effort: ""`;
   - every harness gets its own task ID prefix (for example the harness
     name, sanitized), so `agy` and `claude-code` never collide;
   - with fewer than two harnesses the concurrency block runs one long task
     and checks only that it works in the project workspace and that
     `close` refuses it as `task-working`; `both_working` is recorded as
     `null`, not `false`;
   - it reads `herdr.launch.agy` from a `DEMERZEL_SMOKE_CONFIG` file;
   - its header documents `DEMERZEL_SMOKE_COUNT=1` for a manual agy run,
     since every agy launch may wait for a human.
9. README: requirements and setup mention agy and the `herdr.launch.agy`
   block with an example whose paths are placeholders, not the owner's
   home; the "Not supported yet" list gains read-only agy roles (non-goal
   3).
10. The architecture model updated in the same PR (section 7, "Architecture
    model").
11. `docs/project/verification/<date>-tc-0006-radiant-harness-adapters.md`
    with the entry commit, the Completion report, the evidence of section
    11, the red proof of AC-agy-2 and the traceability table. The
    orchestrator adds the smoke, the critique and the CI link.

Do not create additional artifacts without observed need.

## 6. Non-goals

This task **must not**:

- change Radiant, its adapters or the pin; a missing adapter fact is `HOLD`;
- reimplement the Tecbot settings generator or guard installer in
  Demerzel, or name any Tecbot path, file name or key
  (`tecbot-guard.json`, `tecbotAutoApproveAllowlist`, `~/.local/share/...`)
  in `src/`; Demerzel only runs what the user configured and checks the
  result (decision O1);
- pass `--mode plan` or any other mode for read-only roles; agy units run
  with the agent mode of the user's settings, as Claude Code and Codex run
  with the user's own configuration today; proposed follow-up issue
  (section 16);
- auto-approve, answer or bypass any agy prompt, including sandbox-escape
  requests; an agy unit opens under Demerzel but does not run unattended
  (known limit of #60);
- add launch settings for `claude` or `codex`, or change their argv, cwd,
  postcondition or the Codex update override;
- replace `route.ts` by Radiant's reference resolver, or enforce `vendor`
  independence (Radiant routing note: "a decision for #60, not part of this
  change"; left as is, recorded in section 16);
- clean up the session settings file or the before-tab log on `close`;
- translate untouched Portuguese messages (#41);
- launch a real harness, run the owner's Tecbot scripts, or use session
  `lab`;
- add a runtime or development dependency.

Finding an improvement outside this scope does not authorize implementing
it. Record it as an observation or Learn Back candidate.

## 7. Functional requirements

Each item points to the Spec 0.21 section that output 1 writes, which stays
the source once written.

Harness facts (outputs 2 to 4; Spec 2.5 and 3):

- [ ] H1. `readCatalog` reads, for each candidate adapter of the chosen
  rule, `cli` (a non-empty string without whitespace) and `efforts` (an
  array of unique non-empty strings, possibly empty) from its
  `provides.json`, beside the models it reads today. Either out of shape is
  `validator-failed`, as the other catalog files. Extra keys stay ignored.
- [ ] H2. `prepareDispatch` gets a factory
  `(facts: ReadonlyMap<harness, { cli; efforts }>) => Backend` instead of a
  backend, calls it once after the catalog is read, routes with that
  backend's `harnessSupport`, and returns the backend with the task. The CLI
  runs the core `dispatch` with that backend. Every refusal before the
  catalog read is unchanged and builds no backend.
- [ ] H3. `HerdrBackend` takes the facts map as its required third
  constructor argument, in exactly this order:
  `new HerdrBackend(env, config, facts, options?)`; no default for `facts`.
  The order keeps `env` and `config` where they are at `5318475`, so the
  red proof of section 11 constructs the old backend cleanly (critique,
  blocker). `harnessSupport(h)` is `ok` only when `h` is an own
  key of the map and its `cli` has a launch branch (`claude`, `codex`,
  `agy`) and, for `agy`, `herdr.launch.agy` is configured. Otherwise the
  reason, in English, is exactly one of: `no adapter launch facts for <h>`;
  `<h> uses cli <cli>, which the herdr backend cannot launch`;
  `<h> uses cli agy, which needs herdr.launch.agy in the Demerzel configuration`.
  Inherited names (`constructor`, `__proto__`, `toString`) are never
  supported. Each reason already starts with the harness name, so
  `route.ts` pushes it as is, never `<h>: <reason>`.
- [ ] H4. Commands other than `dispatch` build the backend with an explicit
  empty map. Nothing they call reads the facts (P1), so `status`, `wait`,
  `collect`, `close` and `resume` never need Radiant, and a moved or broken
  Radiant checkout never stops them.
- [ ] H5. No harness list remains in `src/herdr/` (AC-agy-3). A test in
  `test/radiant/`, which has the pinned checkout, takes its forbidden words
  from that checkout, not from a list of its own: every adapter directory
  name that is not also some adapter's `cli` (today `claude-code`,
  `agy-claude`, `agy-orchestrator`) and every level of every adapter's
  `efforts`. It fails when any file of `src/herdr/` has one of them as a
  string literal in single, double or back quotes, or as an object key
  (quoted or bare, such as `codex:` in a record), or when it compares
  `.harness` with `===`, `!==`, `==` or `!=`. The only per-tool literals
  left are the `cli` values of the three launch branches and their argv.
- [ ] H6. An adapter added to a copy of the pinned checkout, with a known
  `cli`, is routed and supported with no Demerzel source change; one with an
  unknown `cli` is skipped by `route` with the H3 reason naming it, and
  `dispatch` refuses `no-viable-candidate` when no other candidate is
  viable.

Effort (output 3; Spec 2.5):

- [ ] E1. `prepare` applies `plan.effort` only when it is in the adapter's
  `efforts`; any other level is omitted, with the reason
  `effort <level> is not in the adapter efforts of <h> (<list or "none">)`
  recorded in `recorded`, before the first effect, as today.
- [ ] E2. With `efforts: []`, as for every agy adapter, a non-null effort is
  always omitted with that reason; the model ID alone sets the depth, and no
  `--effort` or `-c model_reasoning_effort` ever reaches `agent start` for
  `cli: agy`. In practice the routed effort is already `null`, because
  `check_dispatch.py routing` refuses an effort outside the adapter's list;
  E1 and E2 are the backend's own guard for direct core callers such as the
  smoke.
- [ ] E3. The effort flag is per `cli`: `claude` takes `--effort <level>`,
  `codex` takes `-c model_reasoning_effort=<level>`, `agy` has none. A
  future agy adapter that lists efforts still gets none passed, with the
  reason `cli agy takes no effort flag`.

Configuration (output 5; Spec 2.4):

- [ ] C1. `herdr.launch` is optional. When present it is an object whose
  only allowed key is `agy`; any other key is `config-invalid` naming it.
  `herdr.launch.agy` is an object with exactly:
  - `before_tab`: a non-empty array of argv arrays, each non-empty, every
    element a string without control characters, the first an absolute
    path. An element exactly equal to `{worktree}`, `{session_settings}` or
    `{agy_settings}` is a token, replaced at launch by the paths of G1;
    an element of the form `{name}` (`^\{[A-Za-z0-9_-]+\}$`) that is not one
    of the three refuses, so a misspelled token never passes as a literal;
    any other element is passed as is. `{agy_settings}` must appear in at
    least one command, or nothing would write the file agy reads;
  - `path_prepend`: optional array of absolute directory paths without `:`
    or control characters;
  - `env`: optional object from names matching `^[A-Z_][A-Z0-9_]*$`, other
    than `PATH`, to strings without control characters.
  Unknown keys refuse. Validation reads no path on disk.
- [ ] C2. Every violation is `config-invalid`, exit `2`, for every command,
  before any effect, with an English message naming `herdr.launch`, the
  offending key or index (keys quoted with `JSON.stringify`) and the rule,
  never an `env` value; `next` is the existing English
  "Fix the herdr block of the Demerzel configuration and run again."
- [ ] C3. The owner's setup is expressible without code and without
  changing the owner's scripts:

  ```json
  "launch": { "agy": {
    "before_tab": [
      ["<settings generator>", "{worktree}", "{session_settings}"],
      ["<guard installer>", "{worktree}", "{session_settings}"],
      ["<settings filter>", "{session_settings}", "{agy_settings}"]
    ],
    "path_prepend": ["/tmp/tecbot-agy/shim"],
    "env": { "LC_ALL": "C" }
  } }
  ```

  The generator and the guard installer are called exactly as by hand. The
  settings filter is the owner's own command, outside this repository,
  that writes the agy-only copy without the keys agy refuses (T1); the
  README example shows it as a placeholder. Absolute paths live in the
  user's `config.json`, generated by the dotfiles; Demerzel source and
  tests never contain the owner's home or a Tecbot key name.
- [ ] C4. `herdr.session` and `herdr.workspace_labels` keep their rules.

agy launch (output 3; Spec 2.5), for any harness whose `cli` is `agy`:

- [ ] G0. For every supported harness, `prepare` records the adapter's
  `cli` in `preparation` (`cli: "claude"`, `"codex"` or `"agy"`), beside the
  data it records today, so P1 can key on it for every new task.
- [ ] G1. For `cli: "agy"`, `prepare` also records, before the first
  effect: `sessionSettingsFile`, `<logDir>/agy-session-settings.json`, a
  per-task path offered to the user's commands for their own settings;
  `agySettingsFile`, `<logDir>/agy-settings.json`, the file agy reads;
  `beforeTabLog`, `<logDir>/agy-before-tab.log`; `beforeTab`, each
  configured argv with its tokens replaced (`{worktree}` by the worktree
  path, `{session_settings}` and `{agy_settings}` by the two files); and
  `tabEnv`, the exact `KEY=VALUE` pairs of G4. They are never re-read from
  the configuration for that task. Both paths are per task, so two agy
  units never share a settings file.
- [ ] G2. `launch` runs the `beforeTab` commands in order through
  `runPreparation` of `src/core/prepare.ts`, with the worktree as cwd, the
  backend's environment, the log `beforeTabLog`, a total limit of 60 s and
  the preparation's grace and settle. No new process site is added (B3).
- [ ] G3. After the commands succeed, `launch` checks, each by `lstat` so a
  symlink fails: `<worktree>/.agents` is a real directory;
  `<worktree>/.agents/hooks.json` is a regular file; and `agySettingsFile`
  is a regular file holding a JSON object. agy 1.5.23 loads hooks only from
  that workspace file, so this is what "guard installed" means to Demerzel;
  it does not read or judge the hook's content or the settings keys, and it
  does not check `sessionSettingsFile`, which belongs to the user's
  commands.
- [ ] G4. Only then `herdr tab create --workspace <recorded> --cwd <worktree> --label <label> --no-focus`
  runs, with one `--env NAME=VALUE` per configured `env` pair, in name
  order (`LC_ALL=C` in the owner's setup), and, when `path_prepend` is set,
  `--env PATH=<path_prepend joined by ":">:<the backend environment PATH>`;
  when `PATH` is unset or empty, only the prepend, with no trailing `:`
  (an empty entry would mean the current directory). The tab's cwd is the
  worktree.
- [ ] G5. The `tab create` answer follows the all-or-nothing confirmation of
  Spec 2.5 unchanged; `created` lists `tab`, `pane`, then `agent`.
- [ ] G6. `herdr agent start <name> --kind agy --pane <pane> --timeout <ms> -- --settings <agySettingsFile> --model <model id>`,
  with no effort flag, no `--mode`, no `--worktree` and no other flag.
  `sessionSettingsFile` never reaches agy.
- [ ] G7. A before-tab command that fails, times out or cannot start, or a
  failed G3 check, ends the task in `launch-failed`, exit `1`, with
  `created` exactly `worktree`, `backend_error` naming the command index
  and program, or the missing file, and the log path, and no herdr effect
  call: no `tab create` and no `agent start` in the fake herdr log.
- [ ] G8. The order is proven: in the timeline log of section 9, shared by
  the fake before-tab commands and the fake herdr, every before-tab entry
  comes before `tab create`, `tab create` before `agent start`, and the
  fake herdr saw `.agents/hooks.json` present at `tab create`.
- [ ] G9. `send`, the snapshot, observation, recovery and `close` treat an
  agy unit like any other; `close --discard-worktree` removes a worktree
  holding the excluded `.agents/` without `--force`.
- [ ] G10. A `claude` or `codex` launch runs no before-tab command, passes no
  `--env` and is byte-for-byte the argv of Spec 2.5 at revision 0.20.

Postcondition and resume (outputs 3 and 4; Spec 2.5):

- [ ] P1. `verifyLaunch` decides from `check.preparation`, never from the
  harness name or the facts map, using the `cli` that G0 records for every
  new task: `cli: "claude"` runs the Claude Code
  postcondition; `cli: "agy"` checks G3's `.agents/hooks.json` again, read
  only, so a request sent later by `resume` still meets the guard; any
  other `cli` passes with no call.
- [ ] P2. A task recorded before revision 0.21 has no `cli` in its
  preparation: it gets the Claude Code postcondition exactly when its
  preparation has a string `worktreeName`, and otherwise passes with no
  call, so legacy Claude Code and Codex tasks keep their behavior.
- [ ] P3. An agy task whose `.agents/hooks.json` is gone at `resume` goes to
  `launch-failed` with the reason naming the file, and the request is not
  sent, as a Claude Code mismatch does today.

Security (Spec 6):

- [ ] S1. The before-tab commands come only from the user's own
  `config.json`, never from the project, `.radiant.json`, Radiant or the
  task; they run with the user's environment, like the preparation of
  Spec 2.6, and their output stays in `beforeTabLog`.
- [ ] S2. `--settings` for agy is the file the user's commands wrote;
  Demerzel adds no permission, mode or trust of its own (decision O2).
- [ ] S3. `env` values travel on the herdr command line and are recorded in
  `recorded`; the Spec says they are not for secrets.

Boundary (output 4):

- [ ] B1. `src/core/` still imports nothing from `src/herdr/` or
  `src/radiant/`, names no Radiant file and knows no `cli` or effort list;
  `bun run test:core` still runs with only `git` and `bun` on `PATH`.
- [ ] B2. `src/herdr/` still names no Radiant path or artifact; the facts
  reach it only through the constructor, from `src/cli/run.ts`.
- [ ] B3. The process boundary test keeps its four allowed files unchanged.

Real herdr scenario (output 8), isolated `dz-test-*` server, `agent start`
refused by the shim:

- [ ] Z1. It never reads or writes session `lab` or the owner's herdr
  configuration, and prints `ownerSessionsTouched: false`.
- [ ] Z2. An agy dispatch with fake before-tab commands opens a tab in the
  project workspace through the real herdr with two `--env` pairs, which
  herdr accepts, and ends `launch-failed` at `agent start` with `created`
  exactly `worktree`, `tab`, `pane`, the guard file present before the tab.
- [ ] Z3. The checks the scenario has today still pass.

Architecture model (output 10), in the same PR:

- [ ] A1. `model.c4`: new external systems `agy` ('Antigravity CLI (agy)',
  `External / CLI harness`) and `launchCommands` ('Configured launch
  commands', `External / local commands`, the user's `before_tab` argv);
  relationships `demerzel.herdrBackend` to `launchCommands` ('runs
  configured before-tab commands in the agy worktree'),
  `herdr .async agy`, `agy .data-flow demerzel.registryStore`; the
  `radiant` and `radiantIntegration` descriptions say the catalog includes
  each adapter's `cli` and `efforts`; `demerzel.cli` to
  `demerzel.herdrBackend` says it composes the backend from herdr config and
  adapter launch facts; `userConfig` mentions `herdr.launch`. Both new
  externals join the `include` lists of view `index` and view
  `containers`, beside `claudeCode` and `codex`.
- [ ] A2. UC-DMZ-01 gains conditional steps, in the existing "when ..."
  style: the catalog read includes `cli` and `efforts`; "when the cli is
  agy: run configured before-tab commands, check the guard file"; "create
  unit tab with configured env and start agy with --settings and --model".
  UC-DMZ-06's verification step names the recorded `cli` (Claude Code
  identity or agy guard file). No new UC ID, so `check-model.ts` is
  unchanged.
- [ ] A3. `docs/architecture/README.md`: the context count ("five
  externals"), the element table row of `demerzel.herdrBackend`, the
  external systems paragraph, the user configuration paragraph and the
  UC-DMZ-01 and UC-DMZ-06 runtime text; `generated/text-alternatives.md`
  regenerated with `text-alternatives.sh --write`, and `--check` passing.

Messages:

- [ ] L1. Every new or changed message, reason, refusal and `next` is in
  English; the route's `sem suporte no backend` becomes the H3 reason.

## 8. Engineering Check

| Baseline | Status | Application in this task | Evidence |
| --- | --- | --- | --- |
| EB-01 Deliberate complexity | REQUIRED | Facts through one constructor argument; three `cli` branches; the agy launch reuses `runPreparation` instead of a new runner; no Tecbot logic copied | Diff review; boundary tests |
| EB-02 Correctness and contracts | REQUIRED | Guard before the tab, checked, never after; launch data recorded before the first effect and never re-read; legacy tasks keep their postcondition | G8 order test; P2 legacy fixtures; G7 no-effect test |
| EB-03 Verification and tests | REQUIRED | Fake herdr and fake commands in `check`; real herdr in the scenario; real agy in the smoke; red proof on `5318475` | Section 11 |
| EB-04 Security and privacy | REQUIRED | Commands only from user config; settings are the user's; no new permission flag of Demerzel's own; env not for secrets | S1 to S3 tests and Spec 6 readback |
| EB-05 Maintainability | REQUIRED | No harness list in `src/herdr/`; a new adapter with a known `cli` needs no code | H5 scan; H6 synthetic adapter test |
| EB-06 Dependencies | REQUIRED | None added | `bun.lock` and `package.json` with no diff |
| EB-07 Diagnosis | REQUIRED | Unsupported harness names the harness, its `cli` and the missing config; a before-tab failure names the command, program and log | Whole-message assertions on route reasons and `backend_error` |
| EB-08 Experience and efficiency | APPLICABLE | agy units open in the owner's project workspace like the others; the before-tab limit bounds the time under the project lock | Scenario Z2; smoke |

### Practices

| Practice | Serves | Why it applies here | Evidence |
| --- | --- | --- | --- |
| `ports-and-adapters` | EB-05 | The `Backend` port changes (`harnessSupport`, `logDir`, `preparation` in the check) | Port diff; B1, B2 |
| `solid-lsp` | EB-02 | The fake backend substitutes the herdr backend in the core suite and must answer `harnessSupport` with the same shape | Core suite against the fake; herdr suite against the fake herdr |
| `test-strategy` | EB-03 | Proof at three layers: fakes, real herdr, real agy | Section 11 |

## 9. Project-specific constraints

- Bun and strict TypeScript, without loosening `tsconfig.json`.
- Every process under test runs with `HOME`, `XDG_STATE_HOME` and
  `XDG_CONFIG_HOME` in the test's own folders; isolated Git as in TC-0001.
- The fake before-tab commands are `/bin/sh` scripts written by the test
  into its sandbox. The fake generator writes the session file as a JSON
  object holding an extra key agy would refuse (a neutral name such as
  `fakeOnlyKey`, never a Tecbot name); the fake guard writes
  `.agents/hooks.json`; the fake filter writes the agy file without that
  key. Each appends one string-array line, such as
  `["before-tab","guard","<worktree>"]`, to a separate timeline log named
  by `FAKE_TIMELINE_LOG`, to which the fake herdr also appends its argv when
  that variable is set. `FAKE_HERDR_LOG` stays herdr-only, so
  `fake.calls()` and its callers keep their `string[]` lines (critique,
  minor 1). A fake used as evidence for a herdr property (the `--env` flag
  repeated, the tab answer) has that property checked by scenario Z2.
- `test/herdr/agy.test.ts`, the AC-agy-2 test, and every helper it loads
  run on `5318475`: it calls only `prepare`, `launch` and `snapshot`,
  never `harnessSupport` or `verifyLaunch`; it imports from `src/` only
  modules and names that exist at `5318475`, as values, with new types
  imported with `import type` only; and `test/herdr/helpers/*.ts` gain no
  runtime import of a new `src/` module. Behavior that needs the new port
  (`harnessSupport`, P1 to P3, config) is tested in other files.
- Tests that need adapter facts read them from the pinned checkout in
  `DEMERZEL_RADIANT_ROOT` (test/radiant) or build a facts map from a
  temporary adapters copy; none hardcodes the section 3 table.
- New messages are in English (owner rule); untouched Portuguese stays.
- Each test names the behavior it protects and the regression that would
  make it fail (Spec 7).

## 10. Dependency policy

### New runtime dependency allowed?

`NO`. No development dependency either. The owner's scripts call
`python3`; that is the user's configured command, not a Demerzel
dependency, and no Demerzel test runs it. If a dependency seems necessary,
it is `HOLD`.

## 11. Verification plan

### Automated

```text
bun install --frozen-lockfile
DEMERZEL_RADIANT_ROOT=~/workspaces/github/faelplg/radiant bun run check
bun run test:core                       (no python3, no Radiant)
bun run scenario:herdr                  (isolated herdr server, never lab)
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_project.py .
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_contract.py docs/project/contracts/TC-0006-radiant-harness-adapters.md --profile docs/project/ENGINEERING-PROFILE.md
npx --yes likec4@1.61.1 validate docs/architecture
ARCHITECTURE_SYSTEMS_ROOT=<clean checkout at the pin> docs/architecture/tools/text-alternatives.sh --check
.github/tests/architecture-drift.test.sh
bun .github/scripts/architecture-drift.ts <entry commit> HEAD
git diff --check <entry commit>
git diff --exit-code <entry commit> -- bun.lock package.json tsconfig.json .gitignore .github .radiant.json .demerzel.json src/cli.ts src/cli/args.ts src/cli/text.ts src/core/prepare.ts src/core/registry.ts src/core/lock.ts src/core/project-config.ts src/core/config.ts src/radiant/validators.ts src/radiant/python.ts src/radiant/project.ts src/radiant/units.ts src/radiant/config.ts docs/project/FRAME.md docs/project/ENGINEERING-PROFILE.md docs/project/contracts docs/architecture/tools docs/architecture/theme
git status --porcelain                  (empty after the final commit)
grep -rnE "[\"'\`](claude-code|agy-claude|agy-orchestrator|minimal|low|medium|high|xhigh|max)[\"'\`]|\.harness\s*[!=]==?|^\s*(codex|claude-code)\s*:" src/herdr/   (no match; a quick check beside the H5 test)
```

`<radiant>` is any clean checkout of `faelplg/radiant` at the pin; the
owner's `~/workspaces/github/faelplg/radiant` is one today.

### Red proof of AC-agy-2

The AC-agy-2 test lives in `test/herdr/agy.test.ts`, under the limits of
section 9. It constructs `new HerdrBackend(env, config, facts)` (H3), which
`5318475` reads as `(env, config, options)` with harmless unknown options,
and uses only `prepare`, `launch` and `snapshot` through the fake herdr. So
at `5318475` it fails on an assertion about the agy launch (the outcome is
`failed` with `harness sem lançamento no backend herdr: agy` and no
`tab create`), never on a missing export, a `TypeError` or a syntax error;
a red run that fails any other way does not count, and the Build fixes the
test until it fails by assertion. The Build:

```text
git worktree add --detach <tmp>/red 5318475
cp test/herdr/agy.test.ts <tmp>/red/test/herdr/
cp test/herdr/helpers/*.ts <tmp>/red/test/herdr/helpers/     (the fake herdr extension it needs)
(cd <tmp>/red && bun install --frozen-lockfile && bun test test/herdr/agy.test.ts)   expect exit 1
bun test test/herdr/agy.test.ts                                                       expect exit 0 on the PR head
git worktree remove <tmp>/red
```

The report quotes the failing test names and assertion lines from the red
run, both exit codes, and the commit of each run.

### In the CI

The same `bun run check` on both systems of the matrix, and the
architecture workflow (drift, theme, validation, text alternatives). The
report carries the links to the green runs on the Build PR.

### Focused verification

- AC-agy-1 and G1 to G8, in the fake herdr: an agy dispatch through the CLI
  over a fixture consumer whose `routing.json` routes to `agy` (and one to
  `agy-claude`), with `herdr.launch.agy` pointing at the fake commands:
  launched, tab in the project workspace, `--cwd` the worktree, the `--env`
  pairs of G4, `agent start --kind agy ... -- --settings <file> --model <id>`,
  the order of G8, `created` `worktree`, `tab`, `pane`, `agent`.
- G7: a failing first command, a failing second command, a command that
  exceeds the limit, a missing program, a guard that writes no file, a
  guard that writes `hooks.json` as a symlink, an `.agents` that is a
  symlink to a real directory, a filter that writes no agy file, an agy
  file that is a symlink or not a JSON object: each `launch-failed`, exit
  `1`, no herdr effect call.
- T1 (G1, G6, C1): the fake generator writes the session file with
  `fakeOnlyKey`, the fake filter writes the agy file without it; `agent
  start` gets `--settings <agySettingsFile>`, never the session file, and
  the file it names has no `fakeOnlyKey`. Each command received its tokens
  replaced by the per-task paths of G1. A config whose `before_tab` has no
  `{agy_settings}`, or has a `{agy-settings}` element, is
  `config-invalid`.
- H3 and L1: agy routed without `herdr.launch.agy`: `no-viable-candidate`,
  exit `2`, no effect, the reason naming the harness, `cli agy` and
  `herdr.launch.agy`; with a fallback candidate in the rule, that candidate
  is chosen instead.
- H6: a synthetic adapter `codex-next` with `cli: codex` in a temporary
  copy of the pinned adapters is dispatched with the Codex argv; one with
  `cli: gemini` is skipped with its reason.
- C1 and C2: each invalid `herdr.launch` shape, for `status` and
  `dispatch`, `config-invalid`, exit `2`, no effect, the message never
  holding an `env` value.
- E1 to E3: effort applied for `claude` and `codex` from the adapter lists
  read at the pin; omitted for agy with its reason; never on the agy argv.
- P1 to P3: `resume` of an agy task with the guard present (sent) and
  removed (`launch-failed`, not sent); legacy Claude Code and Codex task
  fixtures without `cli` (postcondition, and no call).
- G9: `close --discard-worktree` of an agy task with `.agents/` present
  removes the worktree, exit `0`.
- H4: `status`, `close` and `resume` run with `radiant.root` absent from the
  configuration.

### Mutation

The Build breaks each rule on purpose, shows a test failing, and undoes it,
recording the commit before the break and the exit code:

- the before-tab commands run after `tab create` (G8);
- the G3 check skipped, or accepting a symlink for `.agents`, `hooks.json`
  or the agy file;
- the session settings file passed to agy instead of the agy file, or a
  token left unreplaced (G1, G6);
- `PATH` empty producing a trailing `:` (G4);
- `cli` not recorded for a `claude` or `codex` launch (G0);
- a failing before-tab command not stopping the launch (G7);
- `--settings` or `--model` dropped from the agy argv, or an effort flag
  added (G6, E2);
- `PATH` not prepended, or an `env` pair dropped (G4);
- `cli` read from the harness name instead of the facts (H3);
- a `KIND`-like table reintroduced in `src/herdr/` (H5);
- `harnessSupport` true for agy without `herdr.launch.agy` (H3);
- `verifyLaunch` keyed on the harness name, or the legacy `worktreeName`
  rule removed (P1, P2);
- the agy guard check dropped from `verifyLaunch` (P3);
- a before-tab command run for `codex` or `claude` (G10).

### Readback

- Reopen a task recorded by an agy dispatch and check `preparation`
  against G1, and `created` and `backend_ids` against Spec 2.5.
- Reopen Spec 0.21, Plan 0.16 and the architecture README against output 1
  and A1 to A3.
- `git diff --stat <entry commit>` and `git status --porcelain`: no change
  outside section 4.

### Smoke, by the orchestrator

With the owner present, on its own `dz-smoke-*` server and the owner's real
`herdr.launch.agy` (settings generator, guard installer, settings filter,
the `/tmp/tecbot-agy/shim` shim checked to exist first, `LC_ALL=C`) in a
`DEMERZEL_SMOKE_CONFIG` file:
`DEMERZEL_SMOKE_HARNESSES=agy DEMERZEL_SMOKE_COUNT=1 DEMERZEL_RADIANT_ROOT=<radiant> DEMERZEL_SMOKE_REPO=<throwaway repository> bun run smoke:herdr`.
agy is launched through Demerzel as a tab of the project workspace, the
guard log shows the first tool call checked, the agent reads the prepared
file and writes its return, and `close` keeps the workspace. Recorded in
the report: the agy version, the model ID used (Gemini, from the `agy`
adapter, while agy's Claude quota is out, per the issue), and every human
intervention, including sandbox-escape approvals (known limit).

### Independent critique

`REQUIRED`, by the orchestrator outside the Build, after the Completion
report and the green CI: a `radiant-verifier` in a vendor other than the
Build's (the Build is expected on Codex, so `claude-code` or `agy-claude`),
chosen by the owner, run in a named tab of the `demerzel` workspace in
herdr `lab`, reading this contract, Spec 0.21, the diff against the entry
commit and the report. Objections and what was done with each go in the
report. External prerequisites: herdr in session `lab`, the chosen harness
authenticated.

## 12. Acceptance criteria

The task can only be declared `DONE` when:

- [ ] Spec 0.21 and Plan 0.16 carry every item of output 1, written before
  the first code commit;
- [ ] each requirement H1 to H6, E1 to E3, C1 to C4, G0 to G10, P1 to P3,
  S1 to S3, B1 to B3, Z1 to Z3, A1 to A3 and L1 has a test or evidence,
  linked in the traceability table;
- [ ] AC-agy-1: an agy-routed unit is launched in a herdr tab of the
  project workspace with `.agents/hooks.json` present before `tab create`,
  in the fake herdr (G8) and with real agy in the smoke;
- [ ] AC-agy-2: the backend test of agy launch fails on `5318475` by
  assertion and passes on the PR head, both recorded per section 11;
- [ ] AC-agy-3: `claude-code`, `codex`, `agy`, `agy-claude` and
  `agy-orchestrator` all get their kind and efforts from the pinned
  adapters, and the H5 scan finds no harness list in `src/herdr/`;
- [ ] #60: a synthetic adapter with a known `cli` is dispatched with no
  source change (H6);
- [ ] `bun run check` passes in a clean clone with
  `DEMERZEL_RADIANT_ROOT` at the pin, and `bun run test:core` still runs
  without `python3`;
- [ ] the CI `check` and architecture workflows passed on the Build PR;
- [ ] `bun run scenario:herdr` passed with `ownerSessionsTouched: false`,
  herdr version in the report;
- [ ] the smoke ran with real agy, with the model and interventions
  recorded;
- [ ] the mutations of section 11 were shown failing;
- [ ] the independent critique was done in another vendor, each objection
  accepted with a fix or declined with a reason;
- [ ] all applicable checks in section 11 pass;
- [ ] there was no change outside the Allowed scope;
- [ ] relevant limitations are recorded;
- [ ] the final evidence was read, not just presumed from the exit code.

## 13. HOLD conditions

Stop and ask for a decision when:

- any requirement needs a Radiant change: a new adapter field, a changed
  `cli` or `efforts` meaning, or a pin bump;
- a new dependency, runtime or secret seems necessary;
- the real herdr refuses a repeated `--env` on `tab create`, or applies it
  to something other than the launched process;
- `herdr agent prompt` or the snapshot does not work for `--kind agy` in
  the smoke;
- agy no longer loads hooks from `.agents/hooks.json`, or needs another
  file before its first command;
- the Spec 0.21 text of output 1 does not decide a behavior that changes the
  registry, the lifecycle, an exit code, a refusal code, a lock or the
  request;
- the change would need a read-only path, including `src/core/prepare.ts`;
- a test would need the network beyond section 4, the owner's real
  configuration, the owner's Tecbot scripts or session `lab`;
- the Build would not finish, with its critique round and CI, by
  2026-12-11.

`HOLD` is a valid result.

## 14. FAIL conditions

Mark `FAIL` when:

- the criteria of section 12 cannot be met;
- verification shows a regression in the core, the herdr backend, the CLI,
  the preparation or the Radiant integration;
- an agy tab opens, or `agent start` runs, before the before-tab commands
  succeeded and the G3 check passed;
- a `claude` or `codex` launch changes its argv, cwd or postcondition;
- a refusal of C2 or H3 leaves an effect;
- a harness list or effort list remains in `src/herdr/`.

Do not disguise `FAIL` as `DONE WITH NOTES`.

## 15. Change budget

The agent may:

- organize `src/herdr/` and its tests as the work needs, for example a
  `src/herdr/launch.ts` for the per-`cli` argv;
- extend the fake herdr and the Radiant fixture with agy routes, fake
  before-tab commands and the `--env` and guard records;
- write Spec 0.21 and Plan 0.16 exactly as output 1 says.

The agent may not, without HOLD:

- change a read-only path or this contract;
- change the Spec or the Plan beyond output 1;
- change the stack or the CI;
- add features not asked for, such as launch settings for other CLIs, a
  read-only agy mode, prompt auto-approval, or cleanup of launch files.

## 16. Completion report

Written in the verification report of output 11, with Status (`DONE`,
`HOLD` or `FAIL`), Changed, Verification evidence, Engineering notes,
Remaining limitations and Learn Back candidate, in the format of the Radiant
Task Contract template at the reference above. The contract's `DONE` waits
for the green CI, the smoke and the independent critique.

Known limitations, to record in the report:

- an agy unit does not run unattended: the guard auto-approves only the
  read-only group, so sandbox-escape requests wait for a human in the tab;
- read-only roles routed to agy run in the agent mode of the user's
  settings (`auto` in the owner's template), not `--mode plan`; the guard
  is the only brake. Proposed follow-up issue: pass the mode for read-only
  roles from `agents.json` access;
- `route.ts` still ignores `vendor` independence; proposed follow-up issue,
  per Radiant's routing note;
- the guard installer adds `.agents/` to the main checkout's
  `info/exclude`, shared by every worktree of the project;
- the before-tab commands run under the project lock, bounded by 60 s; a
  command left running by an interrupted Demerzel is not tracked by
  recovery, since the backend records no process group;
- the two settings files and the before-tab log stay in `logs/<id>/` after
  `close`;
- the agy launch depends on `/tmp/tecbot-agy/shim/zsh`, which a reboot
  removes; until the owner recreates it (Plan prerequisite), agy commands
  fail inside the sandbox. A persistent shim path is possible only if
  Seatbelt can read it, which `~/.local/share/tecbot-agy/shim` cannot; no
  dotfiles change is proposed until such a path is found;
- the owner's settings filter (C3) must keep up with whatever keys the
  generator adds that agy refuses; Demerzel only checks that the agy file
  is a JSON object, and agy's own refusal surfaces as a failed
  `agent start`;
- herdr `--env` and `--kind agy` were checked on herdr 0.9.5 and agy
  1.5.23; the minimum herdr version stays 0.9.0, and an older server that
  refuses `--env` makes the agy launch fail with the herdr error, after the
  guard was installed;
- a new adapter whose `cli` the backend has no branch for is refused by
  name until Demerzel adds that branch.

## 17. Completion rule

> **Do not declare DONE because the code looks right. Declare DONE only when
> the observable criteria, the applicable engineering and the verification
> evidence converge.**

## 18. Owner decisions

From the owner's own text in the issues (America/Sao_Paulo). They are not
reopened by the Build.

1. **2026-11-17:** "There is no hard-coded harness list. A harness added to
   the Radiant adapters shows up in Demerzel after a pin bump. Tests pass."
   (#60, approved 12:53). **Contract impact:** objective, H1 to H6, AC-agy-3,
   FAIL condition 6.
2. **2026-12-07, 18:22:** dispatching an agy-routed unit through Demerzel
   launches it in a herdr tab with the guard hook installed before the
   first command, and a backend test of that launch fails on `5318475` and
   passes on the PR (#76). **Contract impact:** G0 to G10, the red proof of
   section 11, FAIL condition 3.
3. **2026-12-07, 18:37:** agy enters through the Radiant adapters in #60,
   which closes #76 in the same PR; done-check
   `DEMERZEL_RADIANT_ROOT=~/workspaces/github/faelplg/radiant bun run check`;
   known limits: sandbox-escape requests still need a human, and the live
   smoke uses agy with Gemini while its Claude quota is out, recording the
   model. **Contract impact:** single PR, section 11 smoke, section 16
   limits.

### Open for the owner

Each is decided by the owner before activation; until then the status is
`HOLD`. The recommendation is the contract's default.

- **O1. How Demerzel installs the guard.** Recommended: run the user's
  configured `before_tab` commands (the owner's existing settings generator
  and guard installer, called with `<worktree> <settings file>`, the
  convention both scripts already share), then check
  `.agents/hooks.json`. Discarded: reimplementing both scripts in
  TypeScript, which would copy Tecbot's file format and auto-approve flag
  into Demerzel and drift from the scripts the owner maintains.
- **O2. agy `--settings` and the "no permission flags" rule of Spec 2.5
  and 6.** Recommended: allow it, worded as "Demerzel adds no permission of
  its own; for agy it passes the agy settings file the user's configured
  commands wrote". The owner's template sets `agentMode: auto`
  and `allowNonWorkspaceAccess: true`, as in the hand launch. Discarded:
  launching agy without settings, which would stop at the trust prompt of
  every new worktree.
- **O3. Read-only roles.** Recommended: out of scope here, with a follow-up
  issue to pass `--mode plan` for `access: read` roles, as Radiant's agy
  README asks. Discarded: adding it now, which needs the role access from
  `agents.json` in the task and widens this change.
- **O4. Port rename.** Recommended: `supportsHarness` becomes
  `harnessSupport` with a reason, so an agy unit missing its config is
  refused with an actionable message. Discarded: keeping the boolean,
  which leaves the reason "sem suporte no backend".

### Contract-level refinements

Not owner decisions; they take effect when the owner approves this
contract, and output 1 copies them into Spec section 9 with their discarded
alternatives.

1. **Facts reach the backend through a factory in `prepareDispatch`**, after
   the pin gate and the catalog read of the same checkout. Discarded:
   putting `cli` and `efforts` in the core `Task`, which would make the core
   carry adapter facts; letting `src/herdr/` read `adapters/`, which breaks
   the boundary of TC-0002 EB-05; a mutable setter on the backend.
2. **Resume decides from the recorded preparation**, so it never needs
   Radiant and a pin bump never changes how an existing task is checked.
   Discarded: reading the facts on every command, which would make
   `status` and `close` fail with a broken Radiant checkout.
3. **The agy guard check is a file check**, not a reading of the hook: the
   hook is the user's; Demerzel only refuses to open a tab without one.
4. **Launch files live in the task's `logs/<id>/`**, beside `prepare.log`,
   outside the worktree, so the agent cannot edit its own settings.
   Discarded: inside the worktree's `.agents/`; a parallel state tree.
5. **The `herdr.launch` block accepts only `agy`**, the only `cli` that needs
   it. Discarded: a generic block for every `cli` now, with no user and
   more tests.
6. **Two per-task settings files and whole-element tokens** (T1). Demerzel
   names `{session_settings}` for the user's tooling and `{agy_settings}`
   for agy, both in `logs/<id>/`, and the user's `before_tab` argv place
   them with whole-element tokens. The owner's generator and guard
   installer run unchanged, and a third command of the owner's writes the
   agy-only copy, as the hand launch does with its `.agy.json`. Demerzel
   learns no Tecbot key. Discarded: a configured static `settings_file`
   path, which two concurrent agy units would share; appending a third
   positional argument to every command, which the generator refuses
   (`$# -le 2`); Demerzel stripping unknown keys, which needs agy's
   settings schema or Tecbot's key names; changing the owner's scripts,
   which live outside this repository; partial string interpolation, where
   a typo would pass silently.
