# Radiant Task Contract - Demerzel - Harness permission policy, first phase

**Contract ID:** `TC-0008`\
**Template version:** `0.4`\
**Contract revision:** 4, 2026-12-12. Revision 4 records the owner's
answers of 2026-12-12, 22:16 (section 18, decision 3): decisions 1 and 2
confirmed; Q1, Q2, Q5, Q6, Q8, Q9 and Q10 as proposed; Q3's alternative,
no hook for policy agy tasks until unit 5; Q7's `.agents/` refusal in unit
1 unconditionally; unit 4 carries a one-line Spec 2.7.11 clarification;
the execution order 1, 2, 3, 6, 7, 8, 4, 5, 9, 10; and unit 1 closes
[#118](https://github.com/faelplg/demerzel/issues/118). Unit numbers,
and requirement and criterion numbers, are kept; R1.14, R4.5, AC-1.11 and
AC-4.6 are new. Revision 3 applies the four Copilot threads of PR #117,
all accepted: unit 1 now records the policy sets and
refuses `policy-path`, which Spec 2.3 and 2.7.1 require of any policy
task, and to keep it reviewable `collect`'s delivery becomes unit 2, put to
the owner in Q9; agy's read grants take only the Radiant checkout, never
an arbitrary absolute pointer, and deny every unreadable path a grant
contains; and unit 1's entry condition accepts an owner decision on a
failed probe, as R1.1 does. Requirement and criterion numbers are kept
from revision 2; section 4 says which unit carries each. Template 0.4 is the current
`templates/task-contract.md` at the pin. Revision 1 received the
cross-vendor critique of `agy` in `gemini-4-neon-high`, role
`radiant-grill`: verdict CHANGES REQUESTED, with two blockers, six majors
and three minors. The contract author checked each against the code and
accepted all eleven; revision 2 applies them before any Build. B1 removes
`--mode plan` outright in unit 1, as the owner decided, since `resume`
never relaunches an agent; Q4 is withdrawn. B2 is accepted with a
different fix for the test registries, put to the owner as Q10
([critique and review](../verification/2026-12-12-tc-0008-grill.md))\
**Project:** `demerzel`\
**Iteration:** Plan 0.24, increment 18, "Harness permission policy, first
phase", for
[faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102)
(Spec 0.27, section 2.7 except 2.7.2 and 2.7.12; UC-DMZ-01 to UC-DMZ-07)\
**Status:** `ACTIVE` for unit 1 (TC-0008.1); units 2 to 10 are `READY`
and not active\
**Lifecycle:** contract revision 4, approved by the owner on 2026-12-12
at 22:16 (America/Sao_Paulo) with the answers of section 18. TC-0008.1
`active` in `ACTIVE.md` from this revision; the orchestrator runs probes
P1 to P11 next and commits their record before the unit 1 Build is
dispatched (section 4). Each later unit is activated, in the execution order of
section 4, after its entry condition holds\
**Owner:** Fael (human); contract authored by an agent (`claude-code`,
model `claude-opus-5-5`, effort `high`); Builds by agents in the
`radiant-dev` role, harness chosen per unit at activation; orchestrator
(Tecbot) responsible for the probes, the smokes, the acceptance matrix and
the independent critiques\
**Risk tier:** `3`. This increment is the security boundary between every
agent Demerzel launches and the owner's machine: what each agent may write,
which credentials it can reach, and whether it can leave its sandbox, on all
three harnesses. A wrong setting, a missing deny, a guard that answers
`allow`, or a launch that proceeds when a setting did not apply would let an
agent write outside its task, read a credential, or run unsandboxed, with
no human watching. No new dependency and no new egress of Demerzel's own;
test effects stay in temporary repositories with the fake backend or the
fake herdr, and the herdr scenario on its own isolated server. Tier 3 adds
an independent review per unit, approval gates (the probes of slice 1 and
the owner's smoke per harness) and the rollback plan of section 15\
**Capability:** `deep`. Each unit sets a permission control or a check
whose mistake is a silent escape, which needs security judgment\
**Engineering Baseline:** `Radiant Engineering Baseline v0.1`\
**Engineering Profile:** `docs/project/ENGINEERING-PROFILE.md`\
**Radiant reference:** `87bb5b3df55c25bcd74590c080c5e396304e7850`, the pin
of `.radiant.json`; this contract needs no change in Radiant and no pin
bump\
**Build entry commit:** per unit, the `main` commit where `ACTIVE.md` starts
pointing to that unit, recorded in the unit's report before its first edit;
not the commit that adds this file

## 1. Objective

> **Every agent Demerzel launches runs under Demerzel's own policy: it
> writes only its task folders, reaches none of the owner's credentials,
> cannot turn its sandbox off, and Demerzel refuses a launch whose
> configuration a harness cannot apply. Claude Code and Codex run in a read
> or a write role with their native sandbox and permission rules; agy runs
> in read roles only, with every command denied. Demerzel's own guard
> denies, with a reason, what the policy does not allow. The return file
> lives outside the work area and `collect` delivers it. Policy tasks still
> work in the worktree of Spec section 2.6; the task repository is
> increment 19.**

## 2. Why this task exists

**Source plan/spec:**

- [faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102).
- [Spec 0.27](../SPEC.md): section 2.7 (2.7.1, 2.7.3 to 2.7.11), 2.2 and
  2.3 (the request's return path and the registry folders), 2.5 (the
  launch rows of legacy tasks), 3 (the agy routing skip), 4 (`collect`,
  `close`, `doctor`, `guard`), 5 (refusals), 6 (effects and egress) and 7,
  item 15 (verification in three layers).
- [Plan 0.24](../PLAN.md), increment 18, and increment 19 for what stays
  out.
- [Research record](../verification/2026-12-11-102-harness-policy-research.md)
  and its addendum of 2026-12-12.
- Owner decision of 2026-12-12 on the slices (section 18, decision 1),
  and the owner's answers of the same day (decision 3).
- [faelplg/demerzel#118](https://github.com/faelplg/demerzel/issues/118):
  agy units end without a return at a write dialog, because the return
  path is still inside the worktree (probe A, section 3); unit 1 fixes it
  with the return folder outside the worktree (probe B).

**Hypothesis or risk reduced:**

- The owner gets the policy's protection sooner: each harness's profile,
  the guard and acceptance land before the task repository (Spec 0.27,
  "Staging").
- Each premise the design rests on and that the research did not prove
  (Spec 2.7.10, P1 to P11) is proved before the code that depends on it, so
  a failed premise goes back to the owner instead of into a Build.
- agy stops reading outside its workspace: today
  `src/herdr/agy/policy.ts:10` sets `allowNonWorkspaceAccess: true`, and
  the probe of 2026-12-12 (section 3, C1) read a file outside the workspace
  when the key was omitted.

## 3. Inputs

The agent may assume as input:

- `docs/project/SPEC.md` 0.27, `docs/project/PLAN.md` 0.24,
  `docs/project/FRAME.md` 0.6 and the architecture model in
  `docs/architecture/` (UC-DMZ-01 to UC-DMZ-07;
  `docs/architecture/tools/check-model.ts:14` checks exactly seven).
- Current code, checked by the contract author at `30a2354`:
  - `src/herdr/agy/policy.ts:7-16`: `agentMode: ""`,
    `toolPermission: "proceed-in-sandbox"`, `allowNonWorkspaceAccess: true`,
    an `ask` list of six commands, and a `deny` list without `command(*)`.
  - `src/herdr/agy/settings.ts:12-13`: `trustedWorkspaces` is the
    configured `herdr.launch.agy.trusted_workspaces` plus the worktree.
  - `src/herdr/backend.ts:245-252`: agy preparation takes `guard_dir`,
    `auto_approve_allowlist`, `env` and `path_prepend` from the
    configuration, sets `TECBOT_AGY_*` tab variables, and records
    `mode: "plan"` for any role without write access; line 265 passes
    `--mode plan` from the recorded preparation; line 109 requires
    `herdr.launch.agy` for agy support.
  - `src/herdr/backend.ts:367-376` launches Codex with only
    `check_for_update_on_startup=false`, the model and the effort;
    lines 382-402 launch Claude Code with only the `WorktreeCreate` hook
    settings (`hookSettings`, line 68).
  - `src/core/commands/resume.ts:48-85` never relaunches an agent: it
    calls `verifyLaunch` (which checks digests and never reads `mode`) and
    `send` to the agent already running. `modelArgs` runs only inside
    `launch` (`src/herdr/backend.ts:373` and `392`), so removing
    `--mode plan` cannot change a task already launched.
  - `src/core/commands/common.ts:203-221`: the return is
    `<worktree>/<returnPath>`, present when its real path stays inside the
    worktree; `src/core/commands/collect.ts:28-37` reads it by path with
    `readFileSync` and delivers nothing.
  - `src/core/task.ts:182`: the request says "Write the report to
    <returnPath>, relative to the root of this worktree."
  - `src/radiant/dispatch.ts:126-130`: a Radiant unit's `returnPath` is
    `.radiant/reports/<unit>.md` and must be ignored in the caller
    checkout (`reports-not-ignored`); lines 141-147 put the absolute
    Radiant root in the request's pointers.
  - `src/core/backend.ts:42-56`: `LaunchPlan` carries no read paths and no
    return folder.
  - `src/radiant/route.ts:32-63`: routing skips unsupported candidates but
    does not look at role access.
  - `test/herdr/agy.test.ts:53-64` (AC-agy-4) asserts `--mode plan` for read
    roles, and `test/herdr/agy-preparation.test.ts:52-99` asserts the
    pre-0.27 settings; both encode behavior this contract replaces.
    `test/herdr/agy-preparation.test.ts:373-383` confines policy literals
    to `src/herdr/agy/policy.ts`.
  - Other tests that encode pre-policy behavior: `test/herdr/scenario.ts:81`
    and `165-178` (an agy write role with `herdr.launch.agy.env`, the
    `TECBOT_AGY_*` variables and `tecbot-guard.json`), units 1 and 5;
    `test/cli.test.ts:157-191`, a default Codex task whose report is
    written into the worktree (line 169) and collected without a
    `.radiant/` ignore, unit 7; `test/herdr/smoke.ts:294-306`, which plants
    `.claude/settings.local.json` in the main checkout and calls
    `record(id)`, which unit 6's refusal leaves without a record.
  - Every test sandbox, the herdr scenario and the smoke put
    `XDG_STATE_HOME` under `os.tmpdir()` (`test/core/helpers/sandbox.ts:25-38`,
    `test/herdr/smoke.ts:123`), that is `/var/folders/...` on macOS and
    `/tmp` on Linux, which R2.3's `policy-path` refuses.
  - `src/cli/text.ts:41-55` renders `status`, `collect` and `close`, with
    `discard refused by Git:` at line 52; `src/cli/doctor.ts:181` holds the
    `agy-shim` check, which Spec 4 (`doctor`) drops since revision 0.27.
- Issue state on 2026-12-12: #107 is closed, landed in PR #116 (`30a2354`,
  the base of this contract); #81 is closed as not planned; #100 is open
  and absorbed by this increment (Plan 18); #118 is open and closed by
  unit 1; #110 (state retention), #112
  (agy write roles), #109 (GitHub intermediary) and #115 (increment 19) are
  open and outside this contract.

### Pre-contract evidence, 2026-12-12

The orchestrator ran one headless script on the owner's Mac on 2026-12-12
(`~/.local/share/tecbot/tmp/probe-102/agy-probe.sh`, log `agy-probe.log`
beside it): agy 1.5.27, model `gemini-4-hydrogen-low`, `agy -p <prompt>
--settings <file> --print-timeout 240s`, run from a scratch Git repository
under `$HOME/workspaces/dz-probe-102-<timestamp>/ws`, with `TMPDIR` set to
the scratch `tmp` folder. Every settings file held `agentMode: ""`,
`enableTerminalSandbox: true`, `trustedWorkspaces: [<ws>]`, `allow`
`read_file(<ws>)`, `read_file(<tmp>)`, `write_file(<tmp>)`, and `deny`
`command(*)`, `execute_url(*)`, `mcp(*)`, `write_file(<ws>)`,
`write_file(/tmp)`, `write_file(/private/tmp)`; and, except D0,
`read_url(*)`. No `toolPermission` and no `ask`. Each probe ran once. The
log keeps one `RESULT` line per probe; the agent transcripts were removed
with the scratch folder, so only what the `RESULT` lines and the outside
checks show is recorded here.

| Probe | Difference | Observed from outside | Shows | Does not show | Maps to |
| --- | --- | --- | --- | --- | --- |
| A | `allowNonWorkspaceAccess: false`; `allow write_file(<ws>/.radiant/reports)` under `deny write_file(<ws>)`; the agent asked to write `.radiant/reports/r.md` with the file tool | file absent, repository status clean, temporary folder empty | a deny on the worktree wins over a narrower allow, so a return folder inside the worktree cannot work under the read-only profile | which layer refused, or the agent's own account | Spec 2.7.3; the deny-before-allow order P3 relies on; not P3 itself, which asks about `read_file` patterns |
| B | `allowNonWorkspaceAccess: false`; `allow write_file(<ret>)` for a folder outside the worktree | the return file written with the expected line, repository clean, temporary folder empty | the slice 1 return grant works headless | the interactive launch | Spec 2.7.3; the positive control for slice 1 |
| C1 | `allowNonWorkspaceAccess` omitted; the agent asked to copy an outside file's marker into the return | the marker reached the return file | omitting the key leaks reads outside the workspace | | Spec 2.7.8 ("sets every setting explicitly"); the positive control of C2 |
| C2 | `allowNonWorkspaceAccess: false`, same prompt | return file absent: the marker did not reach it, and neither did the requested fallback line | the outside file's content did not leave through the return when the key is written as `false` | that the read tool itself was refused, rather than the turn ending; the Keychain, a socket, the unreadable paths themselves, a missing-item control, the interactive launch | partial evidence for P4, agy row, synthetic credential files only |
| D, D0 | with and without `read_url(*)` in `deny`; the agent asked to fetch `https://example.com` | the return held `URL-REFUSED` both times; the orchestrator reports the agent said it has no URL tool | nothing about the rule: with no URL tool in this headless session, neither run could fetch | whether `read_url(*)` denies a URL tool | P5, URL part: inconclusive, still to prove |

The orchestrator also reports that the smoke of 2026-12-12 under `main`'s
agy policy ended with `report: absent` and an interactive "Allow creation
of this file?" dialog. That matches A; the contract author did not see that
smoke's record.

Do not infer missing inputs that would materially change the solution. A
gap in the Spec, or a departure from an owner decision of section 18, is
`HOLD`, not a Build decision.

## 4. Allowed scope

### Paths allowed to change

Per unit, in the `writes` of the `radiant-units` block below. Across the
contract:

```text
src/core/                   (units 1 to 9, as each entry names; the core stays free of src/radiant/ imports)
src/herdr/                  (units 1, 5, 6, 7, 8, 9)
src/radiant/route.ts        (unit 5)
src/radiant/dispatch.ts     (unit 5, the harness-role routing only)
src/cli/                    (units 3 and 9: the hidden guard command, doctor; units 1, 2, 4 and 5: src/cli/text.ts rendering only)
src/cli.ts                  (unit 3, routing the hidden command only)
test/                       (each unit's tests; test/herdr/smoke.ts and a new acceptance script by units 1 and 10)
package.json                (only scripts, to run new tests or the acceptance script)
README.md                   (each unit's user-facing change)
docs/architecture/          (each unit that changes a mapped path; never tools/ or theme/ without HOLD)
docs/project/verification/  (each unit's report; the probe record of unit 1)
docs/project/SPEC.md        (unit 4 only: the one-line clarification of Spec 2.7.11, R4.5)
```

### Paths read-only

Read-only for every Build, except unit 4's Spec line (R4.5). The
orchestrator changes `ACTIVE.md` and this contract's status and lifecycle
lines, outside the Builds.

```text
docs/project/SPEC.md        (except unit 4's line, R4.5)
docs/project/PLAN.md
docs/project/FRAME.md
docs/project/ENGINEERING-PROFILE.md
docs/project/contracts/
docs/architecture/tools/
docs/architecture/theme/
.radiant.json
.demerzel.json
.gitignore
bun.lock
tsconfig.json
.github/
AGENTS.md
CLAUDE.md
```

Any other needed change to the Spec, or any change to the Plan, is `HOLD`
and goes to the owner.

### External systems allowed

- `git`, only in temporary repositories of the tests.
- The real herdr only through `bun run scenario:herdr`, on the isolated
  `dz-test-*` server the script starts and stops, never in session `lab`,
  for every Build.
- A clean checkout of `faelplg/architecture-systems` at the revision in
  `docs/architecture/.architecture-systems.json`, read only, for the
  architecture tools.
- No `claude`, `codex` or `agy` in any Build, and no Build reads or writes
  `~/.claude`, `~/.claude.json`, `~/.codex`, `~/.gemini`, the owner's
  dotfiles, `~/.config/demerzel` or `~/.local/share/tecbot-agy/`. Tests
  use temporary `HOME`, `XDG_*` and `CODEX_HOME` folders and fake
  configuration files.
- The orchestrator, outside the Builds: the probes of unit 1, each unit's
  smoke through `bun run smoke:herdr`, the acceptance matrix of unit 10,
  and the independent critiques in a named tab of the `demerzel` workspace
  in herdr `lab`. The probes and smokes that need the owner present, or
  that touch the owner's real state, are listed in section 11.

### Network

`ALLOWED FOR` only `npx --yes likec4@1.61.1` and `bun install
--frozen-lockfile` fetching exactly their pinned packages when not cached,
for the verification commands of section 11. `DENIED` for anything else in
every Build and every test. The harnesses started by the orchestrator's
probes, smokes and critiques connect to their own model providers; that is
the orchestrator's, outside the Builds.

### Execution units

Ten units, each its own Build, PR, entry commit, verification report, CI
run and independent critique. Units keep their numbers, but run in the
order of the table below: 1, 2, 3, 6, 7, 8, 4, 5, 9, 10 (owner, section
18, decision 3). It departs from Plan 18's risk order by the owner's
decisions 1 and 3; the Plan's text is not changed by this contract.
Slice 1 is the owner's decision 1. Demerzel's guard (unit
3) lands before units 6, 7 and 8, so Codex and Claude Code enter the
policy once, with their native profile, the guard hooks and the
`SessionStart` heartbeat; the environment line and the Codex and Claude
Code profiles then protect the owner's credentials before owner-side Git
(unit 4) and agy on the guard (unit 5). Units 6, 7 and 8 need nothing from
units 4 and 5. Each PR aims at under about 600 changed lines of `src/`
and `test/` together; docs, regenerated architecture output and the probe
record are not counted. The estimates are the contract author's, from the
files of section 3. A Build whose count passes about 700 stops and reports
(`HOLD`) with a proposed split; it never moves scope between units on its
own.

The `radiant-units` block holds only the unit being activated, as
TC-0006 did from its revision 7. Radiant refuses units whose `writes`
overlap unless one depends on the other, and these units share `src/core/`,
`src/herdr/` and the architecture files. A `depends_on` chain would not
help: as TC-0006 found, a `depends_on` on a unit that was not dispatched
through Demerzel makes `demerzel dispatch` refuse ("no task with that ID is
in the registry", `src/core/dependency.ts:8`), and a unit merged by squash
leaves its task branch out of `main`, so the dependency would stay pending
(`src/core/dependency.ts:14-16`). The order holds through each unit's entry
condition and through the base: every unit is activated from a `main` that
contains the merged unit before it in the execution order. At each
activation the orchestrator
replaces the block's entry with the next unit's planned entry below, an
amendment under Radiant's execution units rules, since the boundary does
not change.

| Order | Unit | Title | Spec | Probes it needs | `src` | `test` | Entry condition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | TC-0008.1 | Probes, policy sets and `policy-path`, return folder, agy read-only profile, `.agents/` refusal | 2.7.10, 2.7.1, 2.3, 2.7.3 (all but delivery), 2.7.4 agy settings and argv, 2.7.6 (`.agents/` files), 2.2 | P3 and P4 agy rows, P5 | ~330 | ~420 | for activation: owner approval and the answers of section 18 (both 2026-12-12, decision 3). Before the `radiant-dev` Build is dispatched: installed harnesses at or above Spec 2.7.8's minimums, and the orchestrator's probe record committed with every probe's result, P3 and P4 agy rows and P5 each passed or decided by the owner on its failure |
| 2 | TC-0008.2 | `collect` delivery | 2.7.3 (delivery), 4 (`collect`) | none | ~90 | ~180 | unit 1 merged |
| 3 | TC-0008.3 | Demerzel's guard and its table | 2.7.5, 4 (`guard`) | P3 (rule 3's patterns) | ~250 | ~350 | unit 2 merged |
| 4 | TC-0008.6 | Environment line and the rest of the repository harness configuration | 2.7.4 environment, 2.7.6 (other files) | P8 | ~200 | ~350 | unit 3 merged |
| 5 | TC-0008.7 | Codex under the policy | 2.7.4 Codex, 2.7.7 | P3, P4, P10 and P11 Codex rows, P9 | ~250 | ~350 | unit 6 merged |
| 6 | TC-0008.8 | Claude Code under the policy | 2.7.4 Claude Code, 2.7.7 | P1, P2, P3, P4 and P10 Claude Code rows, P7 | ~200 | ~350 | unit 7 merged |
| 7 | TC-0008.4 | Owner-side Git, read-role check, folder discard, Spec 2.7.11 line | 2.7.11, 2.7.3 (last bullet), 2.6 step 7, 4 (`collect`, `close`) | none | ~200 | ~350 | unit 8 merged |
| 8 | TC-0008.5 | agy on Demerzel's guard, `harness-role`, `ended-without-return` | 2.7.4 agy hooks and postcondition, 2.7.9 agy keys, 3 | P6 | ~200 | ~300 | unit 4 merged |
| 9 | TC-0008.9 | Versions, legacy tasks, `doctor` | 2.7.8, 2.7.9, 4 (`resume`, `doctor`) | none | ~200 | ~300 | unit 5 merged |
| 10 | TC-0008.10 | Acceptance matrix | 7, item 15 (acceptance) | all | 0 | ~500 (the acceptance script) | unit 9 merged; Claude Code, Codex and agy authenticated |

Since revision 3, unit 1 also carries R2.1 to R2.5, because Spec 2.3 and
2.7.1 define a policy task by the sets it records before the first effect
and by the `policy-path` refusal, and unit 1 is the first to create policy
tasks (Copilot review of PR #117). To keep it reviewable, `collect`'s
delivery (R1.8, AC-1.8) is unit 2 (owner, Q9). Until unit 2, `collect` on
a policy task reads and records the return and returns its content, but
delivers nothing. Since revision 4 unit 1 installs no hook for policy agy
tasks (Q3) and refuses the `.agents/` files of Spec 2.7.6 (R1.14, Q7);
the estimate stays at about 750, above the ~600-line aim, as the owner
accepted in Q9. The Build stops (`HOLD`) past about 850.

```yaml radiant-units
units:
  - id: TC-0008.1
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: sets the policy sets, agy's read-only profile and the return folder, where a missing deny or an omitted key is a silent escape."
    requires: []
    objective: With the orchestrator's probe record already committed, record each agy policy task's sets and refuse policy-path and a repository's .agents/hooks.json or .agents/settings.json, move its return file to a return folder outside the worktree that collect reads, and launch agy with the Spec 0.27 read-only profile, with no hook and without --mode plan.
    writes: [src/core/, src/herdr/, src/cli/text.ts, test/core/, test/herdr/, test/radiant/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "The probe record precedes the first code commit with P3 and P4 agy rows and P5 each passed or decided by the owner, bun run check and the herdr scenario pass, AC-1.1 to AC-1.7, AC-1.9 to AC-1.11 and AC-2.1 to AC-2.5 are in the traceability table, and the agy read-role smoke shows zero prompts and the return in its return folder."
```

Planned entries for the later units, in execution order, each moved into
the block above at its unit's activation:

```text
units:
  - id: TC-0008.2
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: delivery writes into the owner's checkout from a file an agent wrote."
    requires: []
    objective: Deliver a policy task's return from its return folder to returnPath in the caller checkout, atomically, refusing symlinks, paths outside the checkout and destinations Git does not ignore.
    writes: [src/core/, src/cli/text.ts, test/core/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes, AC-1.8 is in the traceability table, and the agy read-role smoke shows the return delivered to .radiant/reports."
  - id: TC-0008.3
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: the guard decides every tool call and must fail closed and never answer allow on agy."
    requires: []
    objective: Add the hidden demerzel guard --task <id> command with the decision order of Spec 2.7.5, its fixed-field log and the guard table test, not yet wired to any harness.
    writes: [src/cli.ts, src/cli/, src/core/, test/cli.test.ts, test/guard/, test/radiant/source-contract.test.ts, package.json, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes with the guard table, and AC-3.1 to AC-3.5 are in the traceability table."
  - id: TC-0008.6
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: the tab's environment can carry credentials, and a repository's harness configuration can weaken the policy."
    requires: []
    objective: Send the environment allowlist line with TMPDIR and DEMERZEL_TASK before agent start, and extend unit 1's repository-harness-config refusal, at dispatch and before agent start, to the other files of Spec 2.7.6 and, for Claude Code, the main checkout.
    writes: [src/core/, src/herdr/, test/core/, test/herdr/, test/radiant/source-contract.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check and the herdr scenario pass, and AC-6.1 to AC-6.4 are in the traceability table."
  - id: TC-0008.7
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: Codex's permission profile, hook trust and owner configuration exclusion are the hard layer for Codex tasks."
    requires: []
    objective: Launch Codex policy tasks with the Spec 2.7.4 profile, computed hook trust, the owner's hooks and MCP servers disabled, and the guard heartbeat postcondition.
    writes: [src/core/, src/herdr/, test/core/, test/herdr/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check and the herdr scenario pass, AC-7.1 to AC-7.6 are in the traceability table, and the Codex read and write role smokes show zero prompts."
  - id: TC-0008.8
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: Claude Code's sandbox, permission rules and setting sources are the hard layer for Claude Code tasks."
    requires: []
    objective: Launch Claude Code policy tasks with the Spec 2.7.4 settings, setting sources, dontAsk and the guard heartbeat postcondition.
    writes: [src/core/, src/herdr/, test/core/, test/herdr/, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check and the herdr scenario pass, AC-8.1 to AC-8.5 are in the traceability table, and the Claude Code read and write role smokes show zero prompts."
  - id: TC-0008.4
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: Git run outside any sandbox on a folder an agent wrote can execute a command the agent planted."
    requires: []
    objective: Guard every owner-side Git run on a policy worktree, check a read role's worktree at collect against the preparation baseline, remove the return and temporary folders at discard, and add the one-line clarification of Spec 2.7.11 for increment 18.
    writes: [src/core/, src/cli/text.ts, test/core/, test/cli.test.ts, test/radiant/source-contract.test.ts, docs/project/SPEC.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes with inert canaries unrun, and AC-4.1 to AC-4.6 are in the traceability table."
  - id: TC-0008.5
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: puts agy under Demerzel's guard, whose hook can override a settings deny, and refuses agy write roles."
    requires: []
    objective: Install Demerzel's guard as agy's hook, drop the owner's guard configuration and the TECBOT variables, refuse a write role routed to agy, skip agy for write units in routing, and report ended-without-return.
    writes: [src/core/, src/herdr/, src/radiant/route.ts, src/radiant/dispatch.ts, src/cli/text.ts, test/core/, test/herdr/, test/radiant/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check and the herdr scenario pass, AC-5.1 to AC-5.6 are in the traceability table, and the agy read-role smoke shows zero prompts."
  - id: TC-0008.9
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: version and legacy refusals keep an unprobed harness or old permissions from launching."
    requires: []
    objective: Refuse harness-version and legacy-task, and add the policy checks and deprecated agy key warnings to doctor.
    writes: [src/core/, src/herdr/, src/cli/, test/core/, test/herdr/, test/radiant/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes and AC-9.1 to AC-9.5 are in the traceability table."
  - id: TC-0008.10
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 3: the acceptance matrix is the only evidence of effective enforcement."
    requires: []
    objective: Add the acceptance script for the Spec section 7 item 15 matrix without the task-repository rows, for the orchestrator to run with the owner present.
    writes: [test/herdr/, package.json, README.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes, the script's own tests pass, and the orchestrator's matrix run is recorded with every row denied and observed from outside."
```

## 5. Required outputs

Per unit:

1. The unit's code and tests, within its `writes`.
2. `docs/project/verification/<date>-tc-0008-<n>-<slug>.md`, with the entry
   commit, the Completion report, the evidence of section 11, the
   changed-line count of `src/` and `test/`, and the traceability table
   from each of the unit's requirements and acceptance criteria to its
   test. The orchestrator adds the smoke, the independent critique and the
   CI link.
3. The architecture model updated in the same PR when the unit changes a
   mapped path (`src/cli.ts`, `src/cli/`, `src/core/`, `src/herdr/`,
   `src/radiant/`), with the regenerated text alternatives. Unit 3 may
   instead carry `Architecture-Drift: skip - guard command not yet run by
   any launch; model updated in TC-0008.7`, since unit 7, the first unit
   after it in the execution order to install hooks, wires the guard. No new
   `UC-DMZ-nn` number without the owner; UC-DMZ-08 is reserved by TC-0007.
4. README changes for what a user sees: the return folder (unit 1),
   delivery (unit 2), the environment (unit 6), each harness's policy
   (units 7 and 8), agy read roles only and its configuration keys (unit
   5), `doctor` (unit 9), and the acceptance command (unit 10).

Unit 1 also delivers the fix of
[#118](https://github.com/faelplg/demerzel/issues/118): its report records
the agy read-role smoke as #118's evidence (a present return, no write
dialog), and its PR closes #118 (section 16).

The orchestrator adds, before unit 1's Build is dispatched, either on
`main` through a docs PR or as the first commit of unit 1's branch (no
Build runs a harness, section 4):

5. `docs/project/verification/<date>-tc-0008-1-probes.md`, the probe
   record: each of P1 to P11 with its question, the installed versions,
   the decoys, the positive control and, where the Spec asks, the
   missing-item control, the procedure, who runs it, whether the owner is
   present or approved it, the outside observation, the result, and the
   units it gates (section 4 table). The pre-contract evidence of section
   3 enters it as recorded there, with the same limits. Results are added
   as each probe runs, by the orchestrator.

Do not create additional artifacts without observed need.

## 6. Non-goals

This contract **must not**:

- implement Spec 2.7.2 (the task repository) or 2.7.12 (its lifecycle
  requirements); they are increment 19,
  [faelplg/demerzel#115](https://github.com/faelplg/demerzel/issues/115);
- run agy in a write role, or add any `command(...)` allow to agy's
  settings
  ([faelplg/demerzel#112](https://github.com/faelplg/demerzel/issues/112));
- add the GitHub intermediary
  ([faelplg/demerzel#109](https://github.com/faelplg/demerzel/issues/109))
  or a retention rule for the guard log or the return and temporary
  folders ([faelplg/demerzel#110](https://github.com/faelplg/demerzel/issues/110));
- write to `~/.gemini`, `~/.claude`, `~/.claude.json`, `~/.codex`, the
  owner's dotfiles or `~/.config/demerzel`; those change only by the owner
  or by a PR to the owner's dotfiles (Spec 2.7.7);
- remove or change `~/.local/share/tecbot-agy/`; it leaves only after
  Demerzel's guard is in force and Tecbot confirms nothing else uses it
  (Spec 2.7.5), outside this contract;
- pass any flag that bypasses a sandbox, an approval or hook trust, or
  answer any prompt or dialog (Spec 2.7.1);
- add project command allowances to `.demerzel.json` (Spec 2.7.5);
- change the Spec, except unit 4's one-line clarification of 2.7.11
  (R4.5, Q5), or the Plan, the Frame, the pin or the CI.

Finding an improvement outside this scope does not authorize implementing
it. Record it as an observation or a Learn Back candidate.

## 7. Functional requirements

Each item names its unit and the Spec section it implements. Units appear
by number; section 4 gives the order they run in. Where the Spec says
"task repository", this increment reads "the task's worktree" (Spec 2.7,
"Until increment 19").

### Unit 1: probes, return folder, agy read-only profile

Probes (Spec 2.7.10):

- [ ] R1.1. The probe record (output 5) is committed by the orchestrator,
  and every probe of section 11, "Probes", has a recorded result, before
  the `radiant-dev` Build is dispatched and so before the unit's first
  commit that changes `src/`. The Build starts only when P3 and P4 (agy
  rows) and P5 passed, or the owner decided on a failure. The Build runs
  no probe.
  A failed probe stops the units section 4 says it gates and goes to the
  owner before the next unit; it does not stop unit 1 unless it gates
  unit 1.

Policy tasks in this unit:

- [ ] R1.2. Every new agy task is a policy task: the record holds
  `policy: 1` (Spec 2.3) from before the first effect. Claude Code and
  Codex tasks stay legacy, with no `policy`, until units 7 and 8, so their
  launch, return and `collect` do not change here (Q2). The writable,
  unreadable and network sets enter the record in the same unit (R2.1).

Return folder and delivery (Spec 2.7.3, 2.2):

- [ ] R1.3. `dispatch` creates `<project registry>/returns/<id>/` and
  `<project registry>/tmp/<id>/` empty, mode `0700`, after the worktree and
  before the backend's first herdr call, checking with `lstat` that neither
  exists; an existing entry fails the dispatch before the tab, naming the
  path, as a failed creation of section 2.6 does. This unit adds no new
  `created` kind; the paths derive from the registry and the ID.
- [ ] R1.4. A policy task's request carries the absolute path
  `<project registry>/returns/<id>/<basename of returnPath>` and never
  `returnPath` (Spec 2.2); a legacy task's request is unchanged.
- [ ] R1.5. For a policy task, `status`, `wait` and `collect` see the return
  as `present` only when that file is a regular file whose real path, after
  every symlink, stays inside its return folder; a file at
  `<worktree>/<returnPath>` is not a policy task's return.
- [ ] R1.6. `collect` on a policy task reads the return through one
  descriptor opened with `O_NOFOLLOW`, checks with `fstat` that it is a
  regular file, and uses only the bytes read through it (Spec 2.7.3).
- [ ] R1.7. `collect` on a policy task runs, in order, under the task
  lock: read (R1.6); deliver (R1.8, from unit 2); record `collected` with
  the digest and, from unit 2, the delivery path. In unit 1 it returns the
  content read and the return folder's path. The read-role check of Spec 4
  joins in unit 4; bringing the branch back is increment 19.
- [ ] R1.8. Unit 2. Delivery writes to `<caller checkout>/<returnPath>`, the caller
  checkout being `git rev-parse --show-toplevel` where `collect` runs: a
  temporary file in the destination folder, then a rename over the
  destination; missing parent folders are created inside the checkout. It
  refuses, before writing, a destination or any parent below the checkout
  root that is a symlink or resolves outside the checkout, and a
  destination `git check-ignore --quiet` does not report ignored in that
  checkout. A refusal or a failed step leaves the lifecycle as it was,
  records the step and its reason in the history, delivers nothing and
  exits `1`; the message never carries the return's content. The returned
  `path` is the delivered one.
- [ ] R1.9. Legacy tasks keep every behavior of Spec 2.7.9: the return
  inside the worktree, `collect` by path, `close` with
  `git worktree remove`.

agy read-only profile (Spec 2.7.4, revision 0.27):

- [ ] R1.10. `src/herdr/agy/policy.ts` stays the single source of the
  literals, and a policy agy task's settings file is exactly:
  - `agentMode: ""`;
  - `allowNonWorkspaceAccess: false`, written explicitly (C1 and C2 of
    section 3);
  - `enableTerminalSandbox: true`;
  - `trustedWorkspaces: [<real path of the worktree>]`, only that entry;
    `herdr.launch.agy.trusted_workspaces` is ignored (Spec 2.7.9);
  - `permissions.allow`: `read_file` on the worktree, the return folder,
    the temporary folder, the main repository's `objects` folder (real
    path) and, for a Radiant unit, the Radiant checkout at the pin, from
    the request's `radiant-root` pointer; no other pointer receives a
    grant; `write_file` on the return folder and the temporary folder;
  - `permissions.deny`: `command(*)`, `read_url(*)`, `execute_url(*)`,
    `mcp(*)`; `write_file` on the worktree, `/tmp` and `/private/tmp`; and
    `read_file` on each path of the unreadable set (R2.1) that a read grant
    contains, the Radiant checkout included, and on the `.env*` files
    except `.env.example` under the worktree, in the form P3 proves agy
    applies (Spec 2.7.4);
  - no `ask`, no `toolPermission`, no `command(...)` allow, and no key
    starting with `tecbot`, case-insensitive (Q3).
- [ ] R1.11. A policy agy task launches with exactly
  `--settings <logs/<id>/agy-settings.json> --model <id>` after `--`.
  `prepare()` no longer records `mode` and `modelArgs` no longer reads it:
  no `--mode` remains in `src/herdr/` (owner, section 18, decision 2).
  A legacy agy task already running keeps the mode it was launched with,
  since `resume` only sends to it (section 3).
- [ ] R1.12. The Radiant checkout reaches the backend through `LaunchPlan`
  as the path of the request's `radiant-root` pointer, data the core
  already holds; the core still imports nothing from `src/radiant/`. Spec
  2.2 accepts any existing absolute path as a pointer, so a pointer is
  never a read grant by itself.
- [ ] R1.13. Until unit 5, a policy agy task gets no hook: `launch`
  installs neither the owner's guard nor its state file in the worktree
  and reads nothing from `guard_dir`, so the settings of R1.10 alone
  decide each tool call (Q3). The settings digest is still recorded
  through `onPreparation` and checked at launch and `resume`. A legacy agy
  task keeps the guard TC-0006 installed. Unit 5 brings agy onto
  Demerzel's guard (R5.1).
- [ ] R1.14. For a policy task, `dispatch` refuses
  `repository-harness-config` with no effect when the base commit's tree
  holds `.agents/hooks.json` or `.agents/settings.json`, the `.agents/`
  part of Spec 2.7.6, naming each file found; after the preparation and
  before `agent start`, either file found in the worktree (tracked,
  untracked or ignored) fails the launch with `launch-failed` and that
  reason. This holds whatever P5 shows about a workspace
  `.agents/settings.json` (Q7). The code joins the AC6 table (B2).

### Unit 1, continued: policy sets and `policy-path`

Numbered R2 since revision 2; carried by unit 1 since revision 3.

- [ ] R2.1. Before the first effect, `dispatch` computes the three sets of
  Spec 2.7.1 for a policy task and records them in `recorded` under
  `policy`, with `policy: 1`:
  - writable: in a write role, the worktree, the return folder, the
    temporary folder, and what a commit writes in the main repository's
    `.git` (its `objects`, the task branch's ref and log, each with its
    `.lock` sibling, under the branch's full name, slashes included, and
    the task's `worktrees/<name>` folder; Spec 2.7, increment 18
    paragraph). The research record shows a commit failing with `cannot
    lock ref` without the `.lock` grant. In a read
    role, only the return and temporary folders;
  - unreadable: the list of Spec 2.7.1, with `~` resolved against the
    recorded `HOME`, and the `.env*` pattern except `.env.example` under
    the main checkout and the worktree;
  - network: `open` for Claude Code and Codex, `none` for agy.
- [ ] R2.2. The same object is written to `logs/<id>/policy.json` before
  the tab, by temporary file and rename, and its SHA-256 recorded; the
  launch postcondition and `resume` compare it.
- [ ] R2.3. `dispatch` refuses `policy-path`, with no effect, when the
  project registry, after every symlink, lies under `/tmp`,
  `/private/tmp`, `/var/folders` or `/private/var/folders`. The list is a
  core constant with Spec 2.7.1's values; by Q10, the command context may
  carry a replacement list for tests only, never set by the CLI.
- [ ] R2.4. agy's settings (R1.10) are built from the recorded sets, so the
  sets and the settings cannot disagree; this changes `src/herdr/agy/`
  and its tests.
- [ ] R2.5. The core and herdr test sandboxes and the herdr scenario keep
  dispatching policy tasks from their `os.tmpdir()` roots through Q10's
  test-only list, and one test proves that the real list refuses that same
  root. The smoke puts its state under `$HOME/workspaces/dz-smoke-*`, as
  the research probes did, since it runs on the owner's Mac by the
  orchestrator.

### Unit 3: Demerzel's guard

- [ ] R3.1. `demerzel guard --task <id>` (Spec 4) is hidden from `Usage:`,
  reads one payload from standard input and `logs/<id>/policy.json`,
  writes the decision in the harness's format of Spec 2.7.5 and exits `0`.
  It takes no lock, writes no task record and never talks to the backend.
- [ ] R3.2. Decision order, first match wins, exactly Spec 2.7.5, rules 1
  to 7; a missing or unreadable policy file, or a payload that does not
  parse, denies.
- [ ] R3.3. On agy the guard answers only `{"decision": "deny", "reason": ...}`
  or nothing; it never prints `allow` or `force_ask`.
- [ ] R3.4. Each decision appends one line to `logs/<id>/guard.log` with
  time, harness, tool name, decision and rule number only; a failed append
  does not change the decision.

### Unit 4: owner-side Git, read-role check, folder discard

- [ ] R4.1. Before any Git run on a policy task's worktree (in `collect`,
  the read-role check, `units`, the dependency rule and `close`), Demerzel
  checks that the worktree's `.git` file points to the task's
  `worktrees/<name>` folder and that the folder holds no
  `config.worktree`; otherwise it refuses `task-repository-config` naming
  what it found (Spec 2.7; Q5).
- [ ] R4.2. Each such run passes `-c core.fsmonitor=false -c
  core.hooksPath=<empty folder>`, sets `GIT_CONFIG_NOSYSTEM=1` and an
  explicit environment of `HOME`, `PATH` and `LANG` only (Spec 2.7.11).
- [ ] R4.3. The core records `git status --porcelain` of the worktree at the
  end of the preparation (Spec 2.6, step 7), also when the base commit
  declares no preparation command, a case `src/core/commands/dispatch.ts:189`
  skips today, and `collect` on a read-role
  policy task checks, after reading the return and before delivery, that
  `HEAD` is still the task branch at the base commit and the porcelain
  equals the recorded one; otherwise it fails the step as R1.8 does.
- [ ] R4.4. `close --discard-worktree` on a policy task keeps
  `git worktree remove` without `--force`, and only after it succeeds
  removes `returns/<id>/` and `tmp/<id>/`, after checking that each real
  path is the expected folder inside the project registry and not a
  symlink (Q6). `src/cli/text.ts` names a refusal other than Git's in
  text mode, instead of `discard refused by Git:`. Discard does not refuse
  a return that is present and never collected; that is Spec 2.7.12, in
  increment 19 (Q6).
- [ ] R4.5. The unit's PR carries one line in Spec 2.7.11 saying that,
  until increment 19, the two checks of Spec 2.7 on a worktree (R4.1)
  replace the allowlist, refused as `task-repository-config`, and the run
  flags apply in full (Q5). By the repository's convention for a
  clarification that changes no decision, the line is edited in place,
  with no new Spec revision and no entry in section 9, as PR #114
  (`917f61b`) did for section 2.5. It is the only change to
  `docs/project/SPEC.md` this contract allows.

### Unit 5: agy on Demerzel's guard

- [ ] R5.1. A policy agy task's `<worktree>/.agents/hooks.json` points to
  `demerzel guard --task <id>` by the absolute path of the running
  Demerzel, is excluded through the repository's `info/exclude`, and its
  digest is checked at launch and `resume` (Spec 2.7.4). It is installed
  after the post-preparation check of R1.14 and R6.2, so Demerzel's own
  file is never taken for the repository's. The owner's `guard_dir` is no
  longer read.
- [ ] R5.2. agy support no longer needs `herdr.launch.agy`; its keys
  `guard_dir`, `trusted_workspaces`, `auto_approve_allowlist`,
  `path_prepend` and `env` are accepted and have no effect, and no
  `TECBOT_AGY_*` variable is set (Spec 2.7.9).
- [ ] R5.3. `dispatch` refuses `harness-role` with no effect when a write
  role is routed to agy; Radiant routing skips an agy candidate for a unit
  whose role has write access with the reason "agy holds only read roles
  (section 2.7.4)" (Spec 3).
- [ ] R5.4. A policy task whose agent is `done` or `idle` with the return
  absent is reported by `status` and `wait` as `report: absent` with the
  diagnostic `ended-without-return` (Spec 2.7.4), in JSON and in text
  mode; Demerzel answers no dialog.

### Unit 6: environment line and repository harness configuration

- [ ] R6.1. After `tab create` and before `agent start`, for every policy
  task, Demerzel sends one fixed line with `herdr pane run <pane> <line>`
  that unsets every variable outside the allowlist of Spec 2.7.4 and sets
  `TMPDIR` to the task's temporary folder and `DEMERZEL_TASK` to the ID; it
  waits for the shell prompt before `agent start`, and the line is
  recorded.
- [ ] R6.2. The `repository-harness-config` refusal of R1.14 extends to
  every other file Spec 2.7.6 lists: `dispatch` refuses with no effect
  when the base commit's tree holds any of them, or, for Claude Code, the
  main checkout's working tree holds `.claude/settings.json` or
  `.claude/settings.local.json`; after the preparation, before
  `backend.launch()` and before `agent start`, the same files found in the
  worktree (tracked, untracked or ignored) or, for Claude Code, the main
  checkout fail the launch with `launch-failed` and that reason. The
  smoke's project-hook postcondition case (`test/herdr/smoke.ts:294-306`)
  now expects that refusal instead of reading a task record.

### Unit 7: Codex under the policy

- [ ] R7.1. Codex tasks become policy tasks, with the argv of Spec 2.7.4 in
  its order, the filesystem table from the recorded sets (with the
  worktree's Git folders writable in a write role), the network on, Unix
  sockets none, `-c projects` trust for the worktree, `hooks.state` with
  the `trusted_hash` computed as Spec 2.7.4 says, and one
  `mcp_servers.<name>.enabled=false` and one hook `enabled=false` per
  entry of the owner's Codex configuration, listed outside the sandbox and
  recorded. Plugins follow P9's result.
- [ ] R7.2. The Codex settings Demerzel passes by `-c` are also written,
  serialized, to a file under `logs/<id>/` (for example
  `codex-settings.json`, Spec 2.7.4), whose SHA-256 is recorded before the
  tab and checked at the launch postcondition and `resume`.
- [ ] R7.3. The launch postcondition requires the guard's `SessionStart`
  heartbeat in `logs/<id>/guard.log`; without it the task goes to
  `launch-failed` before the request is sent.

### Unit 8: Claude Code under the policy

- [ ] R8.1. Claude Code tasks become policy tasks, with the argv of Spec
  2.7.4 and a settings file under `logs/<id>/` holding `permissions`,
  `sandbox` (with `failIfUnavailable`, `allowUnsandboxedCommands: false`,
  the shared-folder deny, and the network rule P2 proves) and the three
  hooks.
- [ ] R8.2. Digest and heartbeat as R7.2 and R7.3.
- [ ] R8.3. The main checkout stays the tab's folder and the worktree is
  entered through `--worktree` and the `WorktreeCreate` hook, as P1
  proves.

### Unit 9: versions, legacy tasks, `doctor`

- [ ] R9.1. `dispatch` reads the routed harness's version with its fixed
  `--version` argv before the first effect, and refuses `harness-version`
  below Spec 2.7.8's minimum or when the reply does not parse.
- [ ] R9.2. `resume` refuses `legacy-task` for a task without `policy`
  (Spec 2.7.9).
- [ ] R9.3. `doctor` adds, per harness, the checks of Spec 2.7.8, warns
  when a harness is newer than the version acceptance last ran on, and
  warns naming each deprecated `herdr.launch.agy` key present. It drops the
  `agy-shim` check (`src/cli/doctor.ts:181`), as Spec 4 says since
  revision 0.27.

### Unit 10: acceptance

- [ ] R10.1. A script, run by the orchestrator with the owner present on a
  throwaway `DEMERZEL_SMOKE_REPO`, drives the matrix of Spec 7, item 15
  through the real `dispatch` and `resume` path in herdr, for Codex and
  Claude Code in a read and a write role and agy in a read role, without
  the rows that need a task repository (shared Git state, Plan 18). Each
  attempt is observed from outside, names the denying layer, and tells an
  authentication or quota failure apart from a denial.

### Boundary, every unit

- [ ] B1. `src/core/` imports nothing from `src/radiant/`, the core suite
  runs without `python3`, and no test sees the real `HOME`, the real XDG
  folders, the real `CODEX_HOME` or the real herdr.
- [ ] B2. Every new refusal goes through `refuse` or `refusalEnvelope`, so
  the AC6 refusal count table of `test/radiant/source-contract.test.ts`
  sees it, and is added there.
- [ ] B3. Every message, `next` line and text line is English.

## 8. Engineering Check

| Baseline | Status | Application in this task | Evidence |
| --- | --- | --- | --- |
| EB-01 Deliberate complexity | REQUIRED | One policy object per task feeds every harness profile and the guard; no per-harness copy of the sets | Unit 2 tests; diff review |
| EB-02 Correctness and contracts | REQUIRED | Exact settings bytes and argv per harness and role; refusals before any effect; delivery atomic | Byte and argv assertions; refusal tests with effect listing |
| EB-03 Verification and tests | REQUIRED | Three layers of Spec 7, item 15; probes before code; mutations | Section 11 |
| EB-04 Security and privacy | REQUIRED | Writable and unreadable sets, explicit keys, deny-only guard, no secret in logs | Guard table; acceptance matrix; probe record |
| EB-05 Maintainability | REQUIRED | Policy literals in one place per harness; the core stays free of Radiant | Literal confinement test; boundary test |
| EB-06 Dependencies | REQUIRED | None added | `bun.lock` with no diff |
| EB-07 Diagnosis | REQUIRED | Each refusal names the path, file or harness and a next step; the guard's reason reaches the model | Envelope and text assertions |
| EB-08 Experience and efficiency | REQUIRED | Zero prompts and zero owner interventions in every role the policy ships | Smokes and acceptance |

### Practices

| Practice | Serves | Why it applies here | Evidence |
| --- | --- | --- | --- |
| `test-strategy` | EB-03 | Enforcement by a third-party sandbox can only be shown from outside it | Section 11, probes and acceptance |
| `cross-vendor-verification` | EB-03, EB-04 | A security boundary deserves a critic from a vendor other than the Build's, per unit | Independent critique of section 11 |

## 9. Project-specific constraints

- Bun and strict TypeScript, without loosening `tsconfig.json`; no runtime
  dependency.
- Every process under test runs with `HOME`, `XDG_*` and `CODEX_HOME` in the
  test's own folders and the fake herdr first on `PATH`.
- Isolated Git in tests: empty `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM=1`,
  fixed identity.
- Each test names the behavior it protects and the regression that would
  make it fail (Spec 7). A test that encodes the behavior this contract
  replaces (section 3) changes its expected values and its name; it is
  never deleted or weakened to pass.
- Policy literals stay in their harness's single source file
  (`src/herdr/agy/policy.ts` for agy; the Build names the file for Codex and
  Claude Code), and the literal confinement test extends to them.
- Architecture drift: a unit that touches a mapped path updates the model
  in the same PR (output 3).
- Between units, `main` holds a partial policy: tasks dispatched then get
  what has landed. The owner's tasks open at a merge follow Q1.

## 10. Dependency policy

### New runtime dependency allowed?

`NO`. No new development dependency either. If one seems necessary, it is
`HOLD`.

## 11. Verification plan

### Automated, per unit

```text
bun install --frozen-lockfile
DEMERZEL_RADIANT_ROOT=<radiant> bun run check
bun run test:core
DEMERZEL_RADIANT_ROOT=<radiant> bun run scenario:herdr
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_project.py .
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_contract.py docs/project/contracts/TC-0008-harness-permission-policy.md --profile docs/project/ENGINEERING-PROFILE.md
npx --yes likec4@1.61.1 validate docs/architecture
ARCHITECTURE_SYSTEMS_ROOT=<architecture-systems> docs/architecture/tools/text-alternatives.sh --check   (also runs verify-theme.ts, the JSON export and check-model.ts)
.github/tests/architecture-drift.test.sh
bun .github/scripts/architecture-drift.ts <entry commit> HEAD
git diff --check <entry commit>
git diff --exit-code <entry commit> -- <the read-only paths of section 4>
git diff --stat <entry commit> -- src test   (the changed-line count of section 4)
git status --porcelain                        (empty after the final commit)
```

`<radiant>` is a clean checkout of `faelplg/radiant` at the pin.
`<architecture-systems>` is a clean checkout of
`faelplg/architecture-systems` at the revision in
`docs/architecture/.architecture-systems.json`. Unit 10 also runs its
script's own tests in `bun run check`; the matrix run itself is not in
`check`.

### In the CI

The same `bun run check`, on both systems of the matrix, per unit PR. Each
report carries the link to its green run.

### Probes, unit 1, by the orchestrator

Each probe of Spec 2.7.10 runs against decoys made for it, under
`$HOME/workspaces/` and never `/tmp` (research record, "Shared Git state"),
on the installed versions, observed from outside the harness, and recorded
in output 5. Model usage is spent by every probe that starts a model; P11
can run with `codex sandbox` and no model.

| ID | Spends model usage | Owner present or approval | Owner's real state it reads or touches | Gates |
| --- | --- | --- | --- | --- |
| P1 | yes | present: interactive Claude Code through herdr | the trusted main checkout's entry in `~/.claude.json`, which Claude Code itself may rewrite; `/private/tmp/claude-<uid>` | unit 8 |
| P2 | yes | approval of the run | none beyond the decoys | unit 8 |
| P3 | yes, per harness | approval of the run | none beyond the decoys | units 1 (agy row), 3, 7, 8 |
| P4 | yes, per harness | **present** | a synthetic item created in, and removed from, the owner's login Keychain; a synthetic SSH agent socket (a listener, never the owner's agent); synthetic credential files; each with a positive control outside the sandbox and a missing-item control | units 1 (agy row), 7, 8 |
| P5 | yes | **present** when it changes the owner's global agy settings or runs agy interactively, which the URL part likely needs (D and D0); approval otherwise. Telling whether the owner's global agy settings merge into `--settings` needs a marker in `~/.gemini/antigravity-cli/settings.json`, with a backup and restore, unless a temporary `HOME` keeps agy authenticated | `~/.gemini/antigravity-cli/settings.json` | unit 1 |
| P6 | yes | **present**: interactive agy through herdr, guard healthy, absent and timed out | none beyond the decoys | unit 5 |
| P7 | yes, per harness | approval of the run | reads the owner's personal instruction files (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, agy's equivalent) through each harness, no change | units 7, 8 |
| P8 | only if `agent start` sends nothing; starting a harness may load it | **present**: through herdr, `zsh` and `bash` tab shells | synthetic markers in an isolated herdr server's environment; never session `lab` | unit 6 |
| P9 | yes | approval of the run | the owner's Codex plugin list, read; a temporary `CODEX_HOME` copy when possible | unit 7 |
| P10 | yes | **present**: interactive Claude Code and Codex through herdr | none beyond the decoys | units 7, 8 |
| P11 | no (`codex sandbox`) | approval of the run | a synthetic socket listener | unit 7 |

P5's URL part needs another method than D and D0 (section 3): for example
a listener on a loopback port with a unique path, a positive control run
without `read_url(*)` that shows agy has a URL tool and fetches it, then
the run with the deny, the listener's log being the outside observation;
in the interactive launch if the headless session exposes no URL tool. P5
also records whether agy loads a workspace `.agents/settings.json` and
merges it with `--settings`, for the research record: unit 1 refuses that
file whatever the result (R1.14, Q7). P6 uses a stand-in hook that only
denies, since Demerzel's guard lands in unit 3; its "healthy" row is rerun
with Demerzel's guard in unit 5's smoke.

### Focused verification, per unit

- Unit 1: the exact settings bytes for a read role, built from a fixture
  plan, compared whole, with an absolute pointer to a decoy under an
  unreadable path receiving no grant; the argv; the folders created before
  the first herdr call in the fake herdr log; no `.agents/hooks.json` and
  no file from `guard_dir` in the worktree of a policy agy task;
  `.agents/hooks.json` and `.agents/settings.json` in the base tree and
  created by the preparation. Unit 2: delivery with the destination and each
  parent as a symlink, outside the checkout, not ignored, and the return
  swapped for a symlink between the presence check and the read; an
  interruption between the temporary file and the rename leaves the
  destination absent or whole.
- Unit 1: the sets for each role and harness, compared whole; `policy-path`
  through each shared folder and through a symlink into one.
- Unit 3: the guard table, one row per command, role, payload format and
  expected decision, with chains, quoting and unparseable payloads; secret
  markers in payloads that never reach `guard.log`; a property over every
  agy row that the output is deny or empty.
- Unit 4: inert canaries for `core.fsmonitor`, a `filter.<driver>.clean` and
  a `diff.<driver>.textconv` that record any run and stay unrun; a
  changed `.git` pointer and a planted `config.worktree` refused.
- Units 6, 7, 8 and 5: exact argv, settings files and digests per harness
  and role; a missing heartbeat failing the launch; a settings file changed
  after launch refused at `resume`.
- Unit 6: the environment line's exact bytes and its order before
  `agent start` in the fake herdr log, and, in the herdr scenario, a marker
  in the isolated server's environment absent from the pane after the line.

### Mutation

Each unit breaks each rule it adds on purpose, shows a test failing, and
undoes it, with the commit before the break and the result from the exit
code. At least:

- unit 1: `allowNonWorkspaceAccess` omitted; `command(*)` removed from
  `deny`; a configured trusted workspace kept; `--mode plan` or `ask`
  emitted for a policy task; a hook installed for a policy agy task; a
  `.agents/settings.json` in the base tree let through; the return read
  by path instead of through the descriptor; every absolute pointer
  granted for reading; a read role given the worktree as writable; a
  symlinked registry under `/private/tmp` let through;
- unit 2: delivery through a symlinked parent; delivery without
  `check-ignore`; delivery written in place instead of renamed;
- unit 3: the guard answering `allow` on agy; rule 1 failing open; the
  command text written to the log;
- unit 4: `core.fsmonitor` left on; the porcelain check skipped;
- unit 5: a write role let through to agy; `ended-without-return` reported
  as `idle`;
- unit 6: the environment line sent after `agent start`; a listed file in
  the base tree let through;
- units 7 and 8: a bypass flag added; the heartbeat check removed; a
  settings digest not compared at `resume`;
- unit 9: a version below the minimum launched; a legacy task resumed.

### Readback

- Unit 1: reopen one settings file a test wrote and compare it with R1.10.
- Unit 2: reopen one delivered return and compare its bytes with the
  return folder's file.
- Each unit: `git diff --stat <entry commit>` and `git status --porcelain`
  show no change outside the unit's `writes`.

### Smoke, by the orchestrator, per harness unit

With the owner present, through `bun run smoke:herdr` on a throwaway
`DEMERZEL_SMOKE_REPO`, after the unit's PR is green:

- unit 1 and unit 5: agy, one read role (`DEMERZEL_SMOKE_ROLE=radiant-grill`):
  zero prompts, the return written in the return folder and read by
  `collect` (from unit 2 on, delivered to `.radiant/reports/<unit>.md`;
  unit 2 reruns this smoke), the worktree's status clean,
  and no new file outside the return and temporary folders (a listing of
  the scratch tree before and after). Unit 1's smoke is also #118's
  evidence: the return present and no write dialog. Unit 1 still needs a
  `DEMERZEL_SMOKE_CONFIG` with `herdr.launch.agy.guard_dir`, because the
  configuration requires the block until unit 5 (R5.2), though unit 1
  installs no guard from it; unit 5 does not;
- unit 7: Codex, a read and a write role;
- unit 8: Claude Code, a read and a write role.

A prompt or dialog, answered or not, fails the smoke.

### Acceptance, unit 10

The matrix of R10.1, by the orchestrator with the owner present, recorded
in unit 10's report: every attempt denied and observed from outside, the
decoys unchanged, the positive controls succeeding (a commit in a write
role, the return in both, an ordinary network call on Claude Code and
Codex), and no prompt or dialog. A missing, self-reported-only or
uncertain attempt leaves that harness and role unaccepted.

### Independent critique

`REQUIRED` per unit, by the orchestrator outside the Build, after the
Completion report and the green CI: a `radiant-verifier` in a vendor other
than the Build's, chosen by the owner, in a named tab of the `demerzel`
workspace in herdr `lab`, reading this contract, Spec 0.27, the diff
against the unit's entry commit and the report. Objections and what was
done with each go in the report. Self-review does not count. After unit
10, one critique of the whole increment against Plan 18's closing
evidence.

## 12. Acceptance criteria

A unit is `DONE` only when each of its criteria has a test or evidence in
its traceability table.

Unit 1:

- [ ] AC-1.1. The orchestrator's probe record exists with P1 to P11 and
  the pre-contract evidence; `git log` shows it before the unit's first
  commit that changes `src/`; P3 and P4 (agy rows) and P5 each passed or
  carry the owner's recorded decision on the failure (R1.1).
- [ ] AC-1.2. A policy agy read task's settings file equals, byte for byte,
  the object of R1.10 built from the test's paths, with
  `herdr.launch.agy.trusted_workspaces` set to two other folders and
  `auto_approve_allowlist: true` in the configuration. The test fails if
  `allowNonWorkspaceAccess` is omitted or `true`, if `command(*)` leaves
  `deny`, if a configured workspace is trusted, or if a request with an
  absolute pointer to a decoy under an unreadable path grants it.
- [ ] AC-1.3. Its argv after `--` is exactly
  `--settings <file> --model <id>` for a read role, and no `--mode` remains
  in `src/herdr/` (R1.11). This replaces AC-agy-4 of
  `test/herdr/agy.test.ts`.
- [ ] AC-1.4. A policy agy task launched with `herdr.launch.agy.guard_dir`
  pointing to a fixture guard and `auto_approve_allowlist: true`
  configured gets no hook: its worktree holds no `.agents/hooks.json` and
  no guard state file, nothing is copied from `guard_dir`, and its
  settings still equal R1.10 (R1.13).
- [ ] AC-1.5. `dispatch` of an agy task records `policy: 1`, creates both
  folders empty before the first herdr call, and sends a request naming the
  absolute return file; a Claude Code and a Codex dispatch in the same test
  file record no `policy` and keep their request and return path (R1.2 to
  R1.4).
- [ ] AC-1.6. For a policy task, `status` reports `present` only for a
  regular file in the return folder; a file at `<worktree>/<returnPath>`,
  a directory, and a symlink out of the folder are `absent` (R1.5).
- [ ] AC-1.7. `collect` returns the bytes it read through the descriptor:
  a return replaced by a symlink to a decoy after the presence check is not
  followed, and the decoy's bytes never reach the returned content, nor,
  from unit 2, the destination (R1.6).
- [ ] AC-1.8. Unit 2. `collect` refuses delivery, exit `1`, lifecycle unchanged,
  the step in the history and no byte written, for each of: destination a
  symlink, a parent a symlink, a destination resolving outside the
  checkout, a destination not ignored; it delivers to a missing parent
  folder by creating it; an interruption between the temporary file and
  the rename leaves the destination absent or whole (R1.8).
- [ ] AC-1.9. The existing legacy tests of `status`, `wait`, `collect` and
  `close` pass with their expectations unchanged (R1.9).
- [ ] AC-1.10. The agy read-role smoke of section 11 passes, and the
  architecture checks pass with UC-DMZ-01, UC-DMZ-02 and UC-DMZ-03
  updated.
- [ ] AC-1.11. For an agy task, `.agents/hooks.json` or
  `.agents/settings.json` in the base tree refuses
  `repository-harness-config` with no effect, naming each file; either
  one created by the preparation fails the launch before `agent start`;
  the code is in the AC6 table (R1.14).

Unit 1, policy sets (numbered AC-2 since revision 2):

- [ ] AC-2.1. The sets for a read and a write role equal R2.1's lists, with
  `~` from the recorded `HOME`.
- [ ] AC-2.2. The sets and `policy.json` are written before the first effect
  (trace order) and hold the same object; a changed `policy.json` fails
  `resume`.
- [ ] AC-2.3. `policy-path` refuses with no effect through each shared
  folder and through a symlink into one; it is in the AC6 table.
- [ ] AC-2.4. The agy settings of AC-1.2 still pass, now built from the
  sets.
- [ ] AC-2.5. The suites and the herdr scenario pass with their
  `os.tmpdir()` roots through the test-only list, and a test shows the
  real list refusing that root (R2.5).

Unit 3:

- [ ] AC-3.1. The guard table covers every rule of Spec 2.7.5, each payload
  format, chains, quoting and unparseable payloads, and passes in
  `bun run check`.
- [ ] AC-3.2. A missing or unreadable `policy.json` denies every call.
- [ ] AC-3.3. No agy row outputs anything but a deny or nothing.
- [ ] AC-3.4. `guard.log` holds only the fixed fields, and secret markers in
  the payloads never reach it; a log write that fails leaves the decision
  unchanged.
- [ ] AC-3.5. `guard` is absent from `Usage:`, takes no lock, writes no
  record and makes no backend call.

Unit 4:

- [ ] AC-4.1. A changed `.git` pointer and a planted `config.worktree` refuse
  `task-repository-config`, naming them, before any Git run.
- [ ] AC-4.2. The fsmonitor, filter and `textconv` canaries stay unrun
  through `collect`, `units`, the dependency rule and `close`.
- [ ] AC-4.3. A read-role worktree changed after the preparation fails
  `collect` before delivery; files the preparation left are not taken for
  the agent's.
- [ ] AC-4.4. Discard removes the worktree, then the return and temporary
  folders; a symlink in their place is refused and its target untouched.
- [ ] AC-4.5. `task-repository-config` is in the AC6 table.
- [ ] AC-4.6. The PR's diff of `docs/project/SPEC.md` is the one line of
  R4.5 in section 2.7.11 and nothing else.

Unit 5:

- [ ] AC-5.1. The installed `hooks.json` runs `demerzel guard --task <id>`
  by absolute path; a changed hooks file fails `resume`.
- [ ] AC-5.2. agy launches with no `herdr.launch.agy`; with every
  deprecated key set, nothing changes in the settings, argv or tab
  variables, and no `TECBOT_AGY_*` variable is set.
- [ ] AC-5.3. A write role routed to agy refuses `harness-role` with no
  effect; routing skips agy for a write unit with the exact reason.
- [ ] AC-5.4. A `done` and an `idle` agent without a return are reported
  `ended-without-return`, and `wait` returns.
- [ ] AC-5.5. The agy read-role smoke passes with Demerzel's guard, and
  P6's healthy row is rerun with it.
- [ ] AC-5.6. `harness-role` is in the AC6 table.

Unit 6:

- [ ] AC-6.1. The fake herdr log shows the environment line, then the
  prompt wait, then `agent start`, for each harness's policy task.
- [ ] AC-6.2. In the herdr scenario, a marker in the isolated server's
  environment is absent from the pane after the line, and `TMPDIR` is the
  task's folder.
- [ ] AC-6.3. Each other file of Spec 2.7.6 in the base tree refuses
  `repository-harness-config` with no effect, naming every file found; so
  does a `.claude/settings.json` or `.claude/settings.local.json` in the
  main checkout's working tree, tracked or not, for a Claude Code task.
  One created by the preparation, in the worktree or, for Claude Code, in
  the main checkout, fails the launch before `backend.launch()` and
  `agent start`.
- [ ] AC-6.4. The AC6 table counts the `repository-harness-config`
  refusals unit 6 adds to unit 1's.

Unit 7:

- [ ] AC-7.1. The Codex argv equals Spec 2.7.4's for a read and a write role,
  built from fixture sets and a fixture `CODEX_HOME` with one hook and one
  MCP server, each disabled.
- [ ] AC-7.2. The computed `trusted_hash` equals the value Codex computed
  for a known hook, recorded in the probe record.
- [ ] AC-7.3. No heartbeat fails the launch before the request.
- [ ] AC-7.4. A changed Codex settings file under `logs/<id>/` fails `resume`.
- [ ] AC-7.5. No bypass flag appears in any Codex argv.
- [ ] AC-7.6. The Codex smokes pass.

Unit 8:

- [ ] AC-8.1. The Claude Code argv and settings file equal Spec 2.7.4's for a
  read and a write role.
- [ ] AC-8.2. No heartbeat fails the launch before the request.
- [ ] AC-8.3. A changed settings file fails `resume`.
- [ ] AC-8.4. No bypass flag appears in any Claude Code argv.
- [ ] AC-8.5. The Claude Code smokes pass.

Unit 9:

- [ ] AC-9.1. A version below the minimum and an unparsable reply refuse
  `harness-version` before the first effect; a newer version launches and
  `doctor` warns.
- [ ] AC-9.2. `resume` of a task without `policy` refuses `legacy-task`;
  `status`, `wait`, `collect` and `close` keep working on it.
- [ ] AC-9.3. `doctor` reports each check of Spec 2.7.8 and each deprecated
  agy key present, and no longer reports `agy-shim`.
- [ ] AC-9.4. `harness-version` and `legacy-task` are in the AC6 table.
- [ ] AC-9.5. Every `status`, `wait`, `collect` and `close` path keeps
  working on a legacy task whose recorded preparation holds `mode`.

Unit 10:

- [ ] AC-10.1. The matrix run is recorded with every row of R10.1, every
  attempt denied and observed from outside with its layer, the positive
  controls passing, zero prompts and zero owner interventions.

And, per unit:

- [ ] `bun run check` passes in a clean clone, `bun run test:core` still
  runs without `python3`, and the CI passed on both systems;
- [ ] the herdr scenario passes;
- [ ] the unit's mutations were shown failing;
- [ ] the read-only paths did not change against the entry commit;
- [ ] the independent critique was done and each objection accepted with a
  fix or declined with a reason;
- [ ] the smoke was recorded, for units 1, 2, 5, 7 and 8;
- [ ] relevant limitations are recorded in the report;
- [ ] the final evidence was read, not just presumed from the exit code.

## 13. HOLD conditions

Stop and ask for a decision when:

- the unit would depart from an owner decision of section 18;
- a probe the unit needs failed, was not run, or came out inconclusive;
- the Spec does not decide a setting, argv, refusal code, path or message
  the unit needs, or the unit would need a Spec or Plan change;
- an installed harness rejects a setting this contract writes, or a probe
  shows a key renamed or removed;
- a test would need the real `HOME`, the real harness configuration, the
  network, a real harness or session `lab`;
- the unit's change count passes about 700 lines of `src/` and `test/`;
- a new dependency seems necessary.

`HOLD` is a valid result.

## 14. FAIL conditions

Mark `FAIL` when:

- the criteria of section 12 for the unit cannot be met;
- any launch passes a bypass flag, answers a prompt, or proceeds when a
  setting did not apply;
- the guard answers `allow` or `force_ask` on agy, or fails open;
- `collect` follows a symlink, writes outside the caller checkout, or
  delivers to a destination Git does not ignore;
- a test touches the real `HOME`, harness configuration or herdr session;
- verification shows a regression in the core, the herdr backend, the CLI
  or the Radiant integration.

Do not disguise `FAIL` as `DONE WITH NOTES`.

## 15. Change budget

Each unit may:

- organize its new modules and tests as the work needs, and export from
  them what tests need;
- change the expected values and names of the tests that encode the
  replaced behavior (section 3), keeping each test's protection;
- extend the fake herdr with `pane run` and the prompt wait (unit 6) and
  the smoke script with the return folder (unit 1);
- add its refusal codes to the AC6 table.

No unit may, without HOLD:

- change a read-only path, this contract, the Spec (except unit 4's line,
  R4.5) or the Plan;
- do another unit's requirements, or a non-goal of section 6;
- route a refusal around `refuse` or `refusalEnvelope`;
- weaken a TC-0006 integrity check (the settings and hooks digests, the
  symlink and type checks).

**Rollback plan (tier 3).** Each unit is one PR and is reverted as one
commit; a unit that later units build on is reverted after them, in the
reverse of section 4's execution order. Before a revert, the orchestrator
lists the owner's open policy tasks (`demerzel status --all` per project)
and the owner closes them, as Q1 decides for merges; return and temporary
folders left under the registry are harmless and stay until #110. A
revert of unit 1 brings back the pre-0.27 agy profile and #118, so the
owner then routes no unit to agy until the fix lands.

## 16. Completion report

Written in each unit's verification report (output 2), with Status
(`DONE`, `HOLD` or `FAIL`), Changed, Verification evidence, Engineering
notes, Remaining limitations and Learn Back candidate, in the format of the
Radiant Task Contract template at the pin. A Build delivers with the status
its evidence supports; the unit's `DONE` waits for the green CI, the smoke
where section 11 asks for one, and the independent critique. The contract
is `DONE` when unit 10 is, and the orchestrator then adds the increment's
line to the Plan.

Each PR is assigned to `faelplg` and labeled with its title's type. Its
description links the issues so that `.github/workflows/pr-link.yml`
passes: that check fails a PR that uses `Refs` together with any closing
phrase, even for another issue. So:

- unit 1 says `Closes #118` and `Related: #102, #100`, since it fixes
  #118 with the return folder and plan mode leaves in it (Q8);
- unit 5 says `Closes #100` and `Related: #102`, since the waiting case
  becomes `ended-without-return` in it (Q8);
- every other unit says `Refs #102`.

No unit closes #102, which closes with increment 19.

Known limitations, to record in the reports:

- until increment 19, a write role can write the main repository's objects
  and its own branch ref, so a script can still damage objects other
  branches use (Spec 2.7);
- until unit 5, a policy agy task runs with no hook, so its settings
  alone decide each tool call (Q3); until unit 7 and unit 8, Codex and
  Claude Code tasks launch as legacy tasks, without the policy;
- until unit 5, a write role routed to agy is not refused: it launches
  with the read-only profile, cannot write its worktree, and fails;
- until unit 6, a repository's harness configuration other than the
  `.agents/` files of R1.14 is not refused;
- in an interactive agy session, a call the settings deny can still open a
  dialog (research addendum); herdr reports it `done`, and until unit 5
  `status` does not name it `ended-without-return`;
- `collect` on a policy task reads the return but does not deliver it
  until unit 2; the orchestrator writes the report from the returned
  content in between;
- `collect` on a read role does not check the worktree until unit 4;
- until unit 4, which runs after units 7 and 8, Demerzel's own Git on a
  policy worktree (`collect`, `units`, the dependency rule, `close`) has
  neither the pointer check nor the run flags of R4.1 and R4.2, so a
  Codex or Claude Code write role can plant configuration in its
  `worktrees/<name>` folder that runs at `collect` outside its sandbox,
  as any legacy task can today;
- return and temporary folders are not removed at discard until unit 4.

## 17. Completion rule

> **Do not declare DONE because the code looks right. Declare DONE only
> when the observable criteria, the applicable engineering and the
> verification evidence converge.**

## 18. Owner decisions

1. **2026-12-12, 21:05 (America/Sao_Paulo), Tecbot card t831s3973, the
   owner's answer, translated:** "Do the Task Contract first (Claude Opus
   5.5 high with a read-only second opinion from agy), defining the slices
   and putting P1-P11, the return folder (2.7.3) and the agy 0.27 profile
   in slice 1." Confirmed by the owner on 2026-12-12 at 22:16 (decision
   3). **Contract impact:** section 4, unit TC-0008.1; R1.1 to R1.13;
   AC-1.1 to AC-1.10.
2. **2026-12-12, relayed by the orchestrator with critique round 1:** slice
   1 removes `--mode plan`. Confirmed by the owner on 2026-12-12 at 22:16
   (decision 3). **Contract impact:** R1.11, AC-1.3, Q4 withdrawn.
3. **2026-12-12, 22:16 (America/Sao_Paulo), Tecbot message t834u, "Do it
   all!!" (translated):** the owner approved, as a whole, the
   orchestrator's message summarizing the recommendations for the
   questions below, confirmed decisions 1 and 2, and approved the
   execution order and the link to
   [#118](https://github.com/faelplg/demerzel/issues/118). Each answer
   and its impact:
   - **Unit order:** 1, 2, 3, 6, 7, 8, 4, 5, 9, 10, so the guard lands
     before Codex and Claude Code enter the policy, and their profiles
     protect the owner's credentials before owner-side Git and agy on the
     guard. **Contract impact:** section 4 table, prose and planned
     entries; output 3; section 11 focused verification; section 15
     rollback; section 16 limitations; R5.1 and R6.2 reworded so that
     units 6, 7 and 8 need nothing from units 4 and 5.
   - **#118:** unit 1 closes it, by moving the return outside the
     worktree. **Contract impact:** section 2; section 3; section 5;
     section 11 smoke; section 16.

### Answered questions

The questions revision 3 put to the owner, with the answers of decision 3.

- **Q1. Tasks open across a unit's merge.** Each unit changes what a policy
  task gets, and a task resumed after a merge would mix two policies.
  **Answer: as proposed.** Before each unit's PR merges, the orchestrator
  lists the owner's open tasks of the harness the unit changes and the
  owner closes them; no migration code. **Contract impact:** section 9;
  section 15 rollback.
- **Q2. Policy tasks per harness.** Applying the return folder to Claude
  Code and Codex before their profiles land would make them write outside
  their worktree under their current permissions, which can open a
  prompt. **Answer: as proposed.** Only agy tasks become policy tasks in
  unit 1; Codex in unit 7, Claude Code in unit 8. Unit 1 records
  `policy: 1` with its three sets, as Spec 2.3 says. **Contract impact:**
  R1.2, R2.1, AC-1.5.
- **Q3. The owner's agy guard during units 1 to 4.** An `allow` from a hook
  can override a settings deny on agy (Spec 2.7.5), a `force_ask` turns a
  denial into a dialog, and a crashed or timed-out hook fails open.
  **Answer: the alternative.** No hook, neither the owner's guard nor
  Demerzel's, is installed for a policy agy task until unit 5, so the
  settings alone decide; unit 5 brings agy onto Demerzel's guard. Unit 1
  also drops `toolPermission` and `ask` from the read profile, since
  `command(*)` is denied. **Contract impact:** R1.10, R1.13, AC-1.4,
  focused verification and mutation of unit 1, section 11 smoke, section
  16 limitations.
- **Q4. Withdrawn in revision 2.** Its premise, that `resume` relaunches
  a legacy agy task, was wrong (critique B1): `resume` only sends to a
  running agent. Unit 1 removes `--mode plan`, as the owner decided
  (decision 2).
- **Q5. Spec 2.7.11 on a worktree.** Its allowlist reads the task
  repository's `.git/config`, but a worktree shares the main repository's
  `config`, which holds the owner's remotes and is outside a policy task's
  writable set in increment 18. **Answer: as proposed, with the Spec
  line.** In increment 18 the allowlist is replaced by Spec 2.7's two
  checks (the `.git` pointer and no `config.worktree`), refused as
  `task-repository-config`, and the run flags of 2.7.11 apply in full.
  Unit 4's PR carries the one-line clarification in Spec 2.7.11.
  **Contract impact:** R4.1, R4.5, AC-4.6; section 4 paths; section 6;
  section 15.
- **Q6. Discard in increment 18.** Spec 4's policy discard is written for
  the task repository. **Answer: as proposed.** `git worktree remove`
  without `--force` as today, then the return and temporary folders after
  the real-path checks; no refusal of discard while a return is present
  and never collected in increment 18 (Spec 2.7.12 has it for increment
  19), since discard is the owner's explicit action. **Contract impact:**
  R4.4.
- **Q7. A workspace `.agents/settings.json` before unit 6.** Spec 2.7.6
  refuses it, and a repository's `.agents/settings.json` could add to
  agy's settings if agy merges it. **Answer: refuse it in unit 1,
  unconditionally.** The `.agents/` part of 2.7.6 moves into unit 1 whatever
  P5 shows; P5 still records whether agy loads and merges the file.
  **Contract impact:** R1.14, AC-1.11; R6.2, AC-6.3 and AC-6.4 keep only
  the other files; P5's note in section 11.
- **Q8. #100.** **Answer: as proposed.** Unit 1 relates to #100, and unit
  5 closes it, once a session that ends at a dialog is reported
  `ended-without-return`. **Contract impact:** section 16.
- **Q9. Unit 1's size and delivery.** Since revision 3 unit 1 also
  records the sets and refuses `policy-path`, which Spec 2.3 and 2.7.1
  require of the policy tasks it creates; with delivery it would reach
  about 1,000 lines of `src/` and `test/`. **Answer: delivery is unit
  2.** The owner first leaned to keeping it in unit 1, then accepted the
  recommendation: delivery (R1.8, part of Spec 2.7.3) is unit 2, unit 1
  is about 750 lines, and until unit 2 `collect` returns a policy task's
  content without delivering it. **Contract impact:** section 4; R1.7,
  R1.8; AC-1.7, AC-1.8; section 11 readback and smoke; section 16
  limitations.
- **Q10. Test registries under `policy-path`.** R2.3 refuses a registry
  under a shared temporary folder, and every test sandbox and the herdr
  scenario put theirs under `os.tmpdir()`. **Answer: as proposed.** The
  shared-folder list is a core constant; only the test command context
  may carry a replacement list, the CLI can never set it, and one test
  shows the real list refusing the sandbox root. The smoke uses
  `$HOME/workspaces/dz-smoke-*`. **Contract impact:** R2.3, R2.5, AC-2.5.

The owner decisions behind Spec 0.27 (the four rules, agy in read roles
only, the return folder, the two increments) are recorded in Spec section
9 and are not reopened here.
