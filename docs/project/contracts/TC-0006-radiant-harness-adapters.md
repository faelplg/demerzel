# Radiant Task Contract - Demerzel - Harness types from the Radiant adapters, and agy

**Contract ID:** `TC-0006`\
**Template version:** `0.4`\
**Contract revision:** 10, 2026-12-10. Revision 10, approved by the owner
on 2026-12-10 after a Copilot thread on PR #97 (section 18, decision 12),
records `settingsSha256`, the SHA-256 of the settings file the launch
wrote, beside `hooksSha256` in the same `onPreparation` call, and `checkGuard`
compares it at launch and at `resume` (G2, K4, P1), so a settings file
replaced by a valid but weaker object, an empty deny list for example,
fails the guard check as a changed `hooks.json` does. It also lets the
unit 2 fix round change the Spec 2.5 sentences that state the recorded
agy data, the callback patch and `checkGuard`. It changes neither the
split, the other outputs nor the acceptance criteria. Revision 9, approved by the owner
on 2026-12-09 after the unit 2 independent critique of PR #97 (section
18, decision 11), closes two gaps that the Build implemented as written
and that Copilot and the critic confirmed: a repeated `onPreparation` key
now stops the launch before the backend's next effect, and the record
keeps its own deep copy of the preparation (output 4); and `HOME` joins
the names `herdr.launch.agy.env` may not set, and the tab gets
`HOME=<recorded home>`, so the settings' `.ssh` deny rule and the `~` of
the user's hook command both use the home G1 recorded, never one
configured or inherited from the herdr server (C1, G4). It also lets the
unit 2 fix round change the Spec and README sentences that state those
rules. It changes neither the split, the other outputs
nor the acceptance criteria. Revision 8 applies the three
Copilot threads of the activation PR #88 to the probe and prerequisite
text, without changing the procedure that ran: the probes run on the agy
installed at probe time, with its version recorded (1.5.27 on 2026-12-09,
1.5.23 when this contract was written); Q3b's expected count and the
section 16 limit become what the probe observed, a plan approval and one
write approval, plus a folder trust prompt for an untrusted worktree; and
the owner's `herdr.launch.agy` block (C3) is needed before the unit 2
smoke, not before its Build, whose tests never read it. Revision 7, approved by the owner
on 2026-12-09 with the unit 2 activation, adds a `radiant-units` block for
unit 2 only, so `demerzel units` can read the active contract and
`demerzel dispatch TC-0006.2` can launch its Build. It changes neither the
two-unit split, the boundary, the outputs nor the acceptance criteria: an
amendment, per Radiant's execution units rules (section 4, "Execution
units"). Revision 6, requested by the owner
on 2026-12-09 before the unit 2 Build, is a minimal amendment that changes
neither the split, the outputs nor the acceptance criteria: the Radiant
reference keeps `ba7011b` and records how unit 2 runs under the project
pin moved by #82; `src/cli/doctor.ts`, added by #83 after
revision 5, enters the allowed paths and H4, because H3's required `facts`
argument breaks its `HerdrBackend` call; and the unit 2 schedule counts
from its activation date, since the dates of revision 5 have passed with
probes Q3 and Q4 not yet run. Revision 1 received the cross-vendor
critique of `agy` in `gemini-4-neon-high`, role `radiant-grill`: verdict
PASS-WITH-CHANGES, with one blocker, two majors, two minors and one nit,
all applied in revision 2 before any Build. Revision 2 also applied Tecbot
finding T1: agy 1.5.23 refuses a `--settings` file holding a key it does
not know. Revision 3 recorded the owner decisions O1 to O4 and proposed a
split. The revision 3 delta received a second critique by the same
reviewer: verdict PASS-WITH-CHANGES, with two blockers, four majors and
three minors; the six that still apply are applied in revision 4, and the
rest fell away with the TypeScript guard (section 18, "Critique of
revision 3"). Revision 4 applies the owner's choice of 2026-12-07, 23:12:
TypeScript for everything except the guard, which stays the owner's Python
hook, in two PRs (section 18, decision 9). The revision 4 delta received
a third critique by the same reviewer (`agy`, `gemini-4-neon-high`,
`radiant-grill`): verdict PASS-WITH-CHANGES, with two blockers, two majors
and four minors, all applied in revision 5 before any Build: the
`onPreparation` callback that persists `hooksSha256` before the tab
(output 4, G2, P1), probe Q3a with a positive control and three outcomes,
`source.json` without the capture date (F1), the settings writer creating
its directory (K2), `realpath` normalization of temporary paths (F1),
probe Q4 hardened, the guard's environment variables pinned in the tab
(G4, K1, C1), `#77` for the unit 1 issue, and the Spec 2.1 harness comment
(output 1) (section 18, "Critique of revision 4"). Revision 5 received a
fourth critique by the same reviewer (`agy`, `gemini-4-neon-high`,
`radiant-grill`): verdict PASS, with no blocker and no major, and three
notes for the Build, recorded at activation: (a) for unit 2,
`src/core/commands/dispatch.ts:234-246` catches every `launch()` throw as
a `backend` failure, so the repeated-key refusal of `onPreparation` must
reach the outcome as `source: "core"` and not as a throw (output 4); (b)
scenario Z2 proves only that herdr accepts an empty `--env K=`, not that
it overrides a value the pane inherits from the server, so unit 1 writes
the G4 fallback into Spec 2.5 and unit 2 need not touch `SPEC.md` (output
1); (c) nits, left as they are: Q3a checks the control first by design,
and Q4's `Q4 STOP` line prints but does not halt a pasted block, so the
orchestrator reads it before going on\
**Project:** `demerzel`\
**Iteration:** Plan 0.16, increment 15 (written by output 1)\
**Status:** `DONE`. Unit 1 (TC-0006.1) is `DONE`: merged in #78, its
section 11 gaps closed by the independent verifier, and the verifier's
findings fixed in #91, all recorded in its report. Unit 2 (TC-0006.2) is
`DONE`: merged in #97, with its evidence in
`docs/project/verification/2026-12-09-tc-0006-2-radiant-harness-adapters.md`\
**Lifecycle:** unit 1 `active` on 2026-12-07, after the owner approved
revision 5 and the unit 1 Build (section 18, decision 10). Deviation from
TC-0003 and TC-0005: the activation is the first commit of the unit 1 PR
branch, `feat/60-radiant-harness-adapters`, not a separate activation PR
to `main`, because the owner approved the PR 1 Build directly. Unit 2 is
activated by the orchestrator in `ACTIVE.md` after unit 1 is merged and
probes Q3 and Q4 of section 11 pass. Unit 2 `active` on 2026-12-09, after
unit 1 merged in #78 and probes Q3a, Q3b and Q4 passed on agy 1.5.27,
recorded in `docs/project/verification/2026-12-09-tc-0006-2-radiant-harness-adapters.md`;
its activation is a docs PR to `main`, and its entry commit is that PR's
merge commit. Unit 1 `done` on 2026-12-09, after the fix of #89 merged in
#91 (`99b272e`) with a cross-vendor critique and green CI. Unit 2, and the
contract, `done` on 2026-12-10, after #97 merged (`d7401ae`) with green CI,
the agy smoke for a `write` and a `read` role, and a cross-vendor critique
of the Build at `8cd29da`. That critique and unit 1's, recorded in its
report, satisfy sections 11 and 16, which require one independent critique
per unit. The four fix rounds after it were reviewed by the orchestrator and Copilot; #101 adds
an independent critique of them on `main`, beyond what the contract
requires. The owner accepted the read role's plan approval reply as
a known limit, tracked in #100\
**Owner:** Fael (human); contract authored by an agent (`claude-code`,
model `claude-opus-5-5`); Build by an agent in the `radiant-dev` role,
expected on Codex; orchestrator responsible for the probes, the smoke and
the independent critiques\
**Risk tier:** `2`. Every `dispatch` changes how it decides what to launch,
for every harness. The herdr backend gains a launch that writes agy
permission settings and installs the owner's guard hook, which decides on
every agy tool call whether to deny, ask a human or auto-approve. A wrong
order, or a missing guard file, would let an agy agent run its first
command without the guard. No secret, no new dependency and no new egress
of Demerzel's own; test effects stay in temporary repositories, with the
fake backend or the fake herdr, and the herdr scenario on its own isolated
server\
**Capability:** `default` for unit 1; `deep` for unit 2, set with its
reason in the `radiant-units` block of section 4\
**Engineering Baseline:** `Radiant Engineering Baseline v0.1`\
**Engineering Profile:** `docs/project/ENGINEERING-PROFILE.md`\
**Radiant reference:** `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d`, the
reference this contract started with, kept by the owner's decision in Spec
0.22 ("Execution history") and Radiant's "No silent update". #82 moved the
project pin in `.radiant.json` to `18e9b251e2d2816dc35bba8f317d90c26f2b413f`,
which changed only Radiant's CI: the `cli` and `efforts` of every adapter
and the role `access` are the same, so section 3 still holds. Wherever this
contract says "the pin" for a command, such as `DEMERZEL_RADIANT_ROOT` in
section 12, it means the `.radiant.json` pin, which `bun run check`
enforces; that move is not a pin bump this contract needs, and is not a
HOLD under section 13. This contract needs no change in Radiant and no pin
bump\
**Build entry commit:** for unit 1, the activation commit on
`feat/60-radiant-harness-adapters` where `ACTIVE.md` starts pointing to
TC-0006.1 (the deviation of the lifecycle line), its SHA recorded in the
unit 1 report before the first Build edit; for unit 2, the `main` commit
where `ACTIVE.md` starts pointing to TC-0006.2, recorded in its report
before the first edit. The red proofs of AC-agy-2 and AC-agy-4 are taken against `5318475`, named by
the issue

## 1. Objective

> **The herdr backend holds no harness list. The herdr agent kind and the
> accepted effort levels of every harness come from the pinned Radiant
> adapters (`provides.json`: `cli` and `efforts`), so a harness added to the
> adapters with a `cli` the backend can launch is dispatched after a pin
> bump with no Demerzel change. A unit routed to `agy`, `agy-claude` or
> `agy-orchestrator` is launched in a herdr tab of the project workspace.
> Before the tab opens, so before the agent's first command, Demerzel
> writes the unit's agy-only settings and installs the owner's agy guard
> hook in its worktree, in TypeScript that matches the owner's scripts on
> golden fixtures. The guard itself stays the owner's Python hook. A unit
> whose Radiant role has `access: read` starts agy with `--mode plan`.**

## 2. Why this task exists

**Source plan/spec:**

- [faelplg/demerzel#60](https://github.com/faelplg/demerzel/issues/60):
  no hard-coded harness list; a harness added to the Radiant adapters shows
  up after a pin bump. Scope extension by the owner, 2026-12-07 18:37: agy
  enters through the adapters in this issue, with AC-agy-1 to AC-agy-3.
- [faelplg/demerzel#76](https://github.com/faelplg/demerzel/issues/76):
  launch agy-routed units through the herdr backend. It blocks
  [faelplg/demerzel#61](https://github.com/faelplg/demerzel/issues/61),
  which makes Demerzel the dispatch path.
- [faelplg/demerzel#77](https://github.com/faelplg/demerzel/issues/77), opened by Tecbot for unit 1 (Feature, milestone demerzel v1.0,
  P1, target 2026-12-09, blocks #60): port the agy session preparation to
  TypeScript with parity tests.
- Owner decisions of 2026-12-07, 22:40, 22:44 and 23:12 (section 18).
- Radiant at the pin: `docs/routing.md`, "Adapter facts" (`cli` is "also
  the herdr launch kind"; `efforts: []` "means no effort control") and "Note
  for Demerzel" (replace `KIND` and `EFFORT` with `cli` and `efforts`; key
  launch branches on `cli`; "read-only roles need `--mode plan`"; refuse a
  discovered harness without launch support by name);
  `adapters/agy/README.md`, "Launch facts for the operator".
- [Spec 0.20](../SPEC.md): 2.4 (configuration), 2.5 (launch table, effort
  rule, postcondition, no permission flags), 3 item 6 (routing), 6
  (security), 7 (verification), 9 (decisions);
  [Frame](../FRAME.md), "O Demerzel nunca" (line 124).
- Use case UC-DMZ-01 (dispatch a unit) and UC-DMZ-06 (resume after a task
  is blocked), in `docs/architecture/model.c4`.

**Hypothesis or risk reduced:**

- Today `src/herdr/backend.ts:16-20` maps only `claude-code` and `codex`.
  dotfiles#31 restored agy routes in `routing.json`, so an agy-routed unit
  fails through Demerzel while it works when the orchestrator drives herdr
  by hand. #61 cannot make Demerzel the dispatch path until this lands.
- The hand launch of agy works only with five steps done in order (session
  settings, settings filter, guard hook, shim and locale, then the agent).
  Done by hand, any of them can be skipped. In Demerzel the order becomes
  code, tested against the fake herdr.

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
  - `skills/radiant-delegation/agents.json`: every agent has `name`,
    `role`, `capability` and `access` (`read` or `write`;
    `validators/check_repository.py:74` refuses any other value). At the
    pin, `radiant-research` and `radiant-grill` are `read`; the other four
    are `write`. Demerzel's `readCatalog` already reads this file for the
    role's capability.
  - `validators/dispatch_formats.py:130`: a unit whose `role` is not an
    agent name is refused (`unknown profile`), so every dispatched unit's
    role, which `prepareDispatch` copies to `task.request.role`, has an
    `access` in `agents.json`.
  - `validators/adapter_facts.py`: an adapter is a directory of `adapters/`
    holding `README.md`, `capabilities.json` and `provides.json`.
  - `validators/dispatch_formats.py`: `check_dispatch.py routing`, which
    Demerzel already runs, refuses a candidate whose `effort` is not in its
    adapter's `efforts`, so a routed agy candidate never carries an effort.
  - `adapters/agy/README.md`, "Launch facts for the operator": pass
    `--model <full ID>`, never `--effort`; "Read-only roles use
    `--mode plan`. Without it the file-creation probe wrote a file. Plan
    mode wrote its own implementation plan in CLI state."; "Pass the mode
    verbatim: an unrecognized `--mode` warns but runs in `auto` with exit
    0. Do not infer read-only access from the exit code."; "launch flags
    belong to the operator/backend, not adapter facts".
- agy 1.5.23 on this Mac (`agy --help`, read only): `--mode` "Set the agent
  execution mode for this session (accept-edits, auto, plan)"; `--settings`
  "Settings for this session only, never saved: a JSON object of
  settings.json keys, inline or as a file path"; `-p` and `--print-timeout`
  for one non-interactive turn; `models` lists models, which Tecbot used on
  2026-12-07 to check that a `--settings` file is accepted.
- Demerzel at `5318475`:
  - `src/herdr/backend.ts`: `KIND` and `EFFORT` (lines 16-20);
    `supportsHarness` (103-105); `prepare` (225-235) builds Claude Code
    hook data keyed on the harness name `claude-code`; `modelArgs` (237-245)
    and `launch` (285-368) branch on `plan.harness === "codex"`, and
    `launch` refuses any harness without a `KIND` entry before building an
    argv (287-288); `verifyLaunch` (374-379) runs the postcondition only
    for `check.harness === "claude-code"`. The constructor is
    `(env, config, options: HerdrOptions = {})`, whose keys are
    `startTimeoutMs`, `paneReadyWaitMs`, `promptTimeoutMs` and
    `postconditionWaitMs`. `src/herdr/backend.ts` already imports `git`
    from `src/core/git.ts`.
  - `src/core/backend.ts:42-54`: `LaunchPlan` has no role;
    `src/core/commands/dispatch.ts:98-110` builds it from the task.
  - `src/radiant/catalog.ts` reads `agents.json` (`name` and `capability`
    only), `capabilities.json` and `provides` (only the `provides` key) for
    the rule's candidates; `route.ts` skips a candidate when
    `supports(harness)` is false, with the reason `sem suporte no backend`;
    `dispatch.ts` passes `ctx.backend.supportsHarness` to `route` and sets
    `task.request.role` to `unit.role`.
  - `src/cli/run.ts` builds one `HerdrBackend(env, herdrConfig)` before any
    command, then `prepareDispatch`, then the core `dispatch`.
  - `src/core/commands/dispatch.ts:27` refuses `task-invalid` when
    `supportsHarness(task.harness)` is false; `resume.ts:50` calls
    `verifyLaunch` with `record.harness`; the backend's `Preparation.data`
    is recorded in `recorded` as `record.preparation`.
  - `test/herdr/boundary.test.ts` allows a process only in
    `src/herdr/run.ts`, `src/core/git.ts`, `src/core/prepare.ts` and
    `src/radiant/python.ts`, and forbids `src/herdr/` from naming Radiant.
  - `test/herdr/helpers/fake-herdr.ts` logs every argv to
    `FAKE_HERDR_LOG`, in call order.
  - `docs/project/FRAME.md:124`: Demerzel never "responde prompts de
    permissão; em `blocked`, reporta ao orquestrador, que leva ao humano".
- The owner's agy tooling in `~/.local/share/tecbot-agy/` (read, not run,
  not modified; the capture script of F1 is the only thing that runs it):
  1. `generate-session-settings.sh <worktree> [outfile]` (82 lines): loads
     `session-settings.template.json`, drops `__WORKTREE__` from
     `trustedWorkspaces`, appends the worktree's real path when absent,
     writes JSON with indent 2 and a final newline; when `.agents/` already
     exists it also mirrors the auto-approve flag into
     `.agents/tecbot-guard.json`. The template holds `agentMode: auto`,
     `allowNonWorkspaceAccess: true`, `tecbotAutoApproveAllowlist: true`,
     ten `trustedWorkspaces` (nine of the owner's repositories and
     `__WORKTREE__`) and `permissions`: 21 `allow` entries (read-only git,
     `rg`, `ls`, `cat`, `head`, the project test and check commands), 6
     `ask` entries (`git push`, `git commit`, `git reset`, `git checkout`,
     `git rebase`, `rm`) and 4 `deny` entries (`sudo`, `rm -rf`,
     `write_file(.env)` and `write_file(<home>/.ssh)`).
  2. `filter-agy-settings.sh <session-settings.json> <agy-settings.json>`
     (48 lines, added by the owner on 2026-12-07 for T1): drops every
     top-level key that starts with `tecbot`, case-insensitive, keeps the
     rest in order, refuses the same path or a non-object, writes
     atomically. Tecbot checked on 2026-12-07 that agy 1.5.23 refuses the
     unfiltered file and accepts the filtered one.
  3. `hooks/install-guard-hook.sh <worktree> [settings]` (44 lines): needs
     an executable `hooks/agy-guard.py` and a `hooks/hooks.json`; refuses
     when `.agents` is tracked or a different `.agents/hooks.json` exists;
     copies `hooks/hooks.json` into `<worktree>/.agents/`; appends
     `.agents/` to `<git common dir>/info/exclude` unless present; writes
     `.agents/tecbot-guard.json` as `{"autoApproveAllowlist": <bool>}` with
     indent 2 and a final newline, the flag read from the settings'
     `tecbotAutoApproveAllowlist`, default `false`; fails when `.agents`
     still shows in `git status`. `hooks/README.md`: agy 1.5.23 loads hooks
     only from the workspace `.agents/hooks.json` or global config;
     `--settings` cannot carry them.
  4. `hooks/hooks.json`: one `PreToolUse` group, matcher `*`, command
     `/usr/bin/python3 ~/.local/share/tecbot-agy/hooks/agy-guard.py`,
     timeout 10. It stays as is (decision 9).
  5. `hooks/agy-guard.py` (724 lines), the guard agy runs: hard denies of
     `sudo` and `rm` with `r` and `f`; denies of `.env*`, `.ssh` and
     `.agents` in commands, `Cwd` and path-like arguments; `force_ask` on a
     sandbox bypass unless auto-approve is on and the command matches
     `hooks/auto-approve-allowlist.txt`; `force_ask` on an unreadable
     payload; a log line per call in `hooks/agy-guard.log`. Auto-approve is
     read from `TECBOT_AGY_AUTO_APPROVE`, else the first
     `.agents/tecbot-guard.json` found walking up from the payload's `Cwd`.
     When auto-approve is on, the allowlist's `relpath` checks resolve
     against that `Cwd`, which the agent supplies (lines 648-655). Its own
     tests stay in `tests/` (27 guard tests, 9 filter tests, a mutation
     check).
  6. The hand launch: `herdr tab create ... --env PATH=/tmp/tecbot-agy/shim:<PATH> --env LC_ALL=C`,
     where the shim directory holds `zsh -> /bin/zsh`, because Seatbelt
     rejects the Nix zsh. Only `/tmp/tecbot-agy/shim` works: Seatbelt
     cannot stat `~/.local/share/tecbot-agy/shim/zsh` (`sandbox-exec`
     denies `file-read-metadata` there). `/tmp` is cleared on reboot, so the
     owner recreates it with
     `mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh`;
     then `herdr agent start <name> --kind agy --pane <p> -- --settings <filtered file>`.
- herdr 0.9.5 on this Mac (`--help` read only): `tab create` takes
  `--env <KEY=VALUE>` ("for the launched process"); `agent start --kind`
  accepts `agy` ("supported agent kind and canonical executable").
- Probe by the contract author, git 2.56.1, in a scratch repository:
  `git worktree remove <worktree>` without `--force` succeeds when the
  worktree holds a `.agents/` directory excluded through
  `<git common dir>/info/exclude`, so `close --discard-worktree` keeps
  working after a guard install.

Not yet known, and settled by the probes of section 11 before the unit 2
Build: whether `--mode plan` restricts a session whose `--settings` holds
`agentMode: auto`, and whether such a session can write its gitignored
return file (Q3); whether agy accepts the settings file and loads the hook
that the unit 1 code writes (Q4).

Do not infer missing inputs that would materially change the solution. A
gap in Spec 0.21, once output 1 writes it, is `HOLD`, not a Build decision.

## 4. Allowed scope

### Paths allowed to change

```text
docs/project/SPEC.md                (output 1; and the revision 9 and 10 sentences of section 15 in the unit 2 fix rounds)
docs/project/PLAN.md                (output 1 only)
src/herdr/
src/radiant/catalog.ts
src/radiant/route.ts
src/radiant/dispatch.ts
src/radiant/index.ts
src/cli/run.ts
src/cli/doctor.ts                   (H4 backend construction only)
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

`src/herdr/agy/` and `test/herdr/fixtures/agy/` are new directories under
these paths. Unit 1 changes only `docs/project/SPEC.md`,
`docs/project/PLAN.md`, `src/herdr/agy/`, `test/herdr/` and
`docs/project/verification/`.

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
  `5318475` in a temporary folder for the red proofs of output 11.
- The real herdr only through `bun run scenario:herdr`, on the isolated
  `dz-test-*` server the script starts and stops, never in session `lab`.
- A clean checkout of `faelplg/architecture-systems` at the revision in
  `docs/architecture/.architecture-systems.json`, read only, for the
  architecture tools.
- The owner's agy tooling, only through the capture script of F1, run once
  by the unit 1 Build on the owner's Mac with `TECBOT_AGY_DIR` passed in,
  against a scratch repository in a temporary folder, writing nothing under
  that directory (F1 checks it). No test of `bun run check` runs it.
- No `claude`, `codex` or `agy`: the probes and the smoke with real agy are
  the orchestrator's, with the owner present.

### Network

`ALLOWED FOR` only `npx --yes likec4@1.61.1` fetching that exact package
when it is not already in the npm cache, for the architecture tools of
output 10. `DENIED` for anything else.

### Execution units

Two units, each its own Build, PR, entry commit, verification report, CI
and independent critique, chosen by the owner on 2026-12-07 (decision 9).
Unit 1 was dispatched by hand and merged in #78 (`6fba72e`) before the
block below existed, so it has no Demerzel registry task and is not listed:
a `depends_on` on it would make `demerzel dispatch TC-0006.2` refuse with
"no task with that ID is in the registry" (`src/core/dependency.ts`). The
dependency holds through the base instead, since every `main` base contains
`6fba72e`. Unit 2 may be dispatched with `demerzel dispatch TC-0006.2`.
`capability: deep` keeps the floor for this tier 2 unit even if routing
changes; on Codex it resolves to the same model as `standard`.

```yaml radiant-units
units:
  # TC-0006.1 merged in #78 (6fba72e) before this block existed, outside
  # the Demerzel registry; its effects are already in every base on main.
  - id: TC-0006.2
    role: radiant-dev
    capability: deep
    capability_reason: "Tier 2: the agy launch must install and check the user's guard hook before the first agent command, a security boundary."
    requires: []
    objective: Read cli, efforts and role access from the pinned Radiant adapters, drop the herdr harness list, and launch agy-routed units with the guard and --mode plan for read roles.
    writes: [src/herdr/, src/radiant/catalog.ts, src/radiant/route.ts, src/radiant/dispatch.ts, src/radiant/index.ts, src/cli/run.ts, src/cli/doctor.ts, src/core/backend.ts, src/core/commands/dispatch.ts, src/core/commands/resume.ts, src/core/fake-backend.ts, src/core/index.ts, test/herdr/, test/radiant/, test/core/, test/cli.test.ts, README.md, docs/architecture/model.c4, docs/architecture/README.md, docs/architecture/generated/text-alternatives.md, docs/project/verification/]
    depends_on: []
    done_when: "bun run check passes at the pin, the agy launch test fails on 5318475 and passes on the PR head, and AC-agy-1 to AC-agy-4 and the #60 synthetic adapter test are in the traceability table."
```

- **Unit TC-0006.1, PR 1: the agy session preparation in TypeScript, with
  parity.** Outputs 1 (Spec 0.21 and Plan 0.16 for the whole contract, in
  its first commit), 11, 12 and 13; requirements K1 to K6 and F1 to F4.
  The module is complete and tested but not yet called by `launch`, so the
  unit has no architectural runtime change, and one of its commits carries
  `Architecture-Drift: skip - agy prep module not yet called by the launch; model updated in TC-0006.2`.
  PR body: `Fixes #77`, `Refs #60`, `Refs #76`, and no closing phrase
  for #60 or #76.
- **Unit TC-0006.2, PR 2: harness facts from the adapters, agy dispatch and
  `--mode plan`.** Built on the merged unit 1, after probes Q3 and Q4
  pass. Outputs 2 to 11; requirements H1 to H6, E1 to E3, M1 to M4, C1 to
  C4, G0 to G10, P1 to P3, S1 to S4, B1 to B3, Z1 to Z3, A1 to A3 and L1;
  AC-agy-1 to AC-agy-4. PR body: `Fixes #60`, `Fixes #76`.

Sizes, in changed lines (added plus removed), estimated from the files of
section 3:

| PR | Source | Tests | Fixtures | Docs | Total | Under ~2,000? |
| --- | --- | --- | --- | --- | --- | --- |
| PR 1 (TC-0006.1) | ~310 | ~720, with the ~150-line capture script | ~120 | ~400 (Spec 0.21 for the whole contract, Plan 0.16, verification) | ~1,550 | yes |
| PR 2 (TC-0006.2) | ~580 | ~1,000 | 0 | ~400 (README, architecture with ~60 regenerated lines, verification) | ~1,980 | at the limit |
| Total | ~890 | ~1,720 | ~120 | ~800 | ~3,530 | |

Without docs, PR 1 is about 1,150 lines and the total about 2,730, inside
the critic's 2,400 to 2,800 estimate for this option. Revision 5 adds
about 80 lines to PR 2 (the `onPreparation` callback and the pinned guard
variables, with their tests), so PR 2 sits at the 2,000-line line, about
50 of it being port call sites. If it passes about 2,000, this moves out of
the count first, without a third PR and without moving scope: the
regenerated `generated/text-alternatives.md` (~60 lines) is generated
output, reviewed by its `--check` and not line by line; then the unit 2
verification report keeps its evidence by reference (each command, exit
code and quoted failing line, never pasted logs), about 120 lines instead
of 200. If PR 2 is still over, the Build reports the count and the owner
reviews it as one PR.

Schedule: unit 1 Build on 2026-12-08, merged in #78 on 2026-12-08.
Probes Q3 and Q4 run after that merge and before unit 2 is activated. Unit
2 dates count from its activation date in the lifecycle line: its Build
within two days of activation, and its critique, CI and smoke within three
days, the same two- and three-day appetite revision 5 gave it.
Any probe that fails stops unit 2 (section 13).

## 5. Required outputs

1. Spec 0.21 and Plan 0.16, in the first commit of unit 1 and before any
   code, in English:
   - Spec header: revision 0.21, the Build date, one sentence saying harness
     launch facts come from the pinned Radiant adapters and agy-routed units
     launch with Demerzel's agy-only settings and the user's guard hook, for
     faelplg/demerzel#60 and #76.
   - Spec 2.1: the `harness` comment of the `Task` type, today
     `// chave do backend: "claude-code" | "codex"`, becomes
     `// a Radiant adapter name; its cli and efforts come from the adapter facts`.
   - Spec 2.4: the `herdr.launch` block in the example and its rules
     (requirements C1 to C4).
   - Spec 2.5: the launch table becomes per `cli` (claude, codex, agy), with
     the agy row of requirement G6 and the mode of M3; the sentence "Tabela
     de lançamento, só para os dois harnesses com adapter Radiant" and the
     effort paragraph are replaced by requirements H1 to H4 and E1 to E3; a
     bullet states the agy launch order (G0 to G9); the postcondition
     bullets state the per-`cli` rule of P1 to P3; the sentence "O backend
     nunca passa flags de permissão ou de bypass" gains the agy exception of
     decision O2, worded as S2; the `Backend` contract gains the optional
     `onPreparation` callback of output 4 and when the core persists it;
     the agy tab environment of G4 is stated with its fallback (when
     herdr refuses an empty `--env` value, only the auto-approve pair is
     kept and the rest is a known limit) and with what Z2 does not prove
     (that a blank value overrides one the pane inherits from the herdr
     server), so unit 2 does not need to edit `SPEC.md`.
   - Spec 2.5, a new subsection "agy session preparation": the settings of
     K1 and K2, the install of K3, the checks of K4 and the source rule of
     K5.
   - Spec 3, item 6: candidate support comes from the backend built with
     the rule's adapter facts (H2, H3), with its English reason; the
     catalog also reads each role's `access` (M1).
   - Spec 6: bullets for requirements S1 to S4.
   - Spec 7: a new item 13, "Harness facts from the Radiant adapters and the
     agy launch (faelplg/demerzel#60, #76)", listing the proofs of section
     11.
   - Spec 9: a "Revision 0.21" table with the owner decisions of section 18
     and the refinements approved with this contract, each with its
     discarded alternative, and this sentence, which reconciles O1 and O2
     with the Frame's "O Demerzel nunca responde prompts de permissão":
     "Demerzel itself never answers a permission prompt. For agy it only
     writes the session-only settings and installs the user's own guard
     hook; the hook decides each tool call, and any prompt that remains
     waits for a human, as the Frame says." `FRAME.md` needs no edit:
     Demerzel still answers no prompt, and the decisions belong to the
     user's hook and to the human.
   - Plan 0.16: header line, "Revision 0.16 gives increment 15 its Spec
     change and its Task Contract", increment 15 at the top of "Próximos"
     in its two units, linking this contract, #60, #76 and #77, and three
     prerequisite rows: owner, before
     unit 2, "the Demerzel `config.json` with `herdr.launch.agy` (C3),
     through the dotfiles"; owner, before unit 2,
     "`/tmp/tecbot-agy/shim/zsh -> /bin/zsh`, recreated after every reboot
     with `mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh`";
     orchestrator with the owner, after unit 1 and before unit 2, "probes
     Q3 and Q4 of TC-0006 section 11, recorded in the unit 2 report".
     Closing the increment in "Feito" is the orchestrator's, after `DONE`.
2. The adapter launch facts and role access in the Radiant integration (H1,
   H2, H6, M1, M2): `readCatalog` also reads `cli` and `efforts` of each
   candidate adapter and `access` of each agent; `prepareDispatch` builds
   the backend from those facts through a factory the CLI passes in, and
   returns that backend with the task.
3. The table-driven herdr backend and the agy launch (H3 to H5, E1 to E3,
   G0 to G10, M3, M4, P1 to P3): no harness name and no effort level in
   `src/herdr/`; launch branches keyed on `cli`; the agy launch calls the
   unit 1 module.
4. The port change in `src/core/backend.ts`, the fake backend, `dispatch`
   and `resume` (B1 to B3): `supportsHarness(harness): boolean` becomes
   `harnessSupport(harness): { ok: true } | { ok: false; reason: string }`;
   `LaunchPlan` gains `logDir`, the task's registry log directory
   (`logs/<id>/`, where `prepare.log` already lives), and `role: string`,
   set to `task.request.role` in `src/core/commands/dispatch.ts`;
   `LaunchCheck` gains `preparation`, the backend data recorded in
   `recorded`. `Backend.launch` gains a fourth, optional parameter,
   `onPreparation?: (patch: Record<string, unknown>) => void`, for launch
   data the backend learns only during the launch, such as `hooksSha256`
   (G2). In `src/core/commands/dispatch.ts`, while the task is `launching`,
   the core's callback adds the patch's keys to `record.preparation`,
   refuses a key that is already there (a launch error, `source: "core"`),
   writes the record, and traces `wrote:preparation`, before it returns, so
   the data is on disk before the backend's next step, as `onCreated`
   already does for resources. Revision 9: a refused patch stops the
   launch, so the backend makes no herdr call after it, and the failure
   is still `source: "core"`, never `backend`, although
   `src/core/commands/dispatch.ts` turns every other throw from `launch()`
   into a `backend` failure; the Build chooses the mechanism (for example
   a core-owned error the callback throws and the core recognizes, or a
   result the backend must honor). A refused patch changes neither the
   record in memory nor the one on disk. `record.preparation` starts as a
   deep copy of the data `prepare` returned, nested arrays and objects
   included, so a backend that later changes its own object at any depth
   never changes the record. No history event is added. The fake backend
   and the other callers may ignore it, and `5318475` ignores a fourth
   argument, so the red proofs are unaffected. Discarded: a preparation
   patch returned on `LaunchOutcome`, which reaches the core only after
   `tab create` and `agent start`, so a crash or a failed outcome in
   between would leave an agy task without `hooksSha256` and `resume`
   without a guard to check.
5. The configuration block `herdr.launch.agy` in `src/herdr/config.ts`
   (C1 to C4).
6. Tests for every requirement of section 7, in `bun run check`, with the
   fake herdr extended to record, at `tab create`, the `--env` pairs and
   whether `<cwd>/.agents/hooks.json`, `<cwd>/.agents/tecbot-guard.json`
   and the settings file exist as regular files at that moment. Those
   observations go to a separate log named by `FAKE_HERDR_OBSERVE_LOG`;
   `FAKE_HERDR_LOG` keeps its format, one `string[]` argv per line, so
   `fake.calls()` and its callers are unchanged.
7. Existing tests change only where they call `supportsHarness`, construct
   `HerdrBackend` or `prepareDispatch` with the old signature, build a
   `LaunchPlan` without `role` or `logDir`, assert the old Portuguese route
   or effort reason, compare a whole `LaunchCheck`, build a `LaunchCheck`
   without `preparation`, or need adapter facts. Known at revision 4,
   besides the `supportsHarness`, constructor and `LaunchPlan` call sites:
   `test/herdr/backend.test.ts:382` (`"não conferido"` becomes the English
   reason of E1); `test/core/launch-check.test.ts:137-144` (the
   `verifyLaunch` arguments gain `preparation`);
   `test/herdr/launch-check.test.ts:130` (the Codex check passes
   `preparation`). Each change goes in the report with the test name and
   the reason.
8. The herdr scenario (Z1 to Z3), run by the unit 2 Build. The smoke, run by
   the orchestrator, accepts `DEMERZEL_SMOKE_HARNESSES` with one or more
   harnesses, among them `agy` alone:
   - it reads the adapter facts, the role access and each harness's `light`
     model from the Radiant checkout in `DEMERZEL_RADIANT_ROOT` (the same
     reader as output 2), builds `HerdrBackend` with those facts, and drops
     the hardcoded `MODELS` table;
   - it omits `effort` from the task when the adapter's `efforts` is empty,
     and otherwise keeps `low`, so `parseTask` never sees `effort: ""`;
   - every harness gets its own task ID prefix (for example the harness
     name, sanitized), so `agy` and `claude-code` never collide;
   - with fewer than two harnesses the concurrency block runs one long task
     and checks only that it works in the project workspace and that
     `close` refuses it as `task-working`; `both_working` is recorded as
     `null`, not `false`;
   - it reads `herdr.launch.agy` from a `DEMERZEL_SMOKE_CONFIG` file;
   - with `DEMERZEL_SMOKE_ROLE` it sets the task's role (default
     `radiant-dev`, `write`), so a run with `radiant-grill` exercises M3;
   - its header documents `DEMERZEL_SMOKE_COUNT=1` for a manual agy run,
     since every agy launch may wait for a human.
9. README: requirements and setup mention agy, the `herdr.launch.agy` block
   with an example whose paths are placeholders, not the owner's home, and
   that the guard is the user's own hook, which Demerzel installs and never
   replaces.
10. The architecture model updated in unit 2 (section 7, "Architecture
    model").
11. `docs/project/verification/<date>-tc-0006-<unit>-radiant-harness-adapters.md`,
    one per unit, with the entry commit, the Completion report, the
    evidence of section 11 for that unit, and its traceability table; the
    unit 2 report also holds the red proofs of AC-agy-2 and AC-agy-4 and
    the mode mutation record. The orchestrator adds the probes, the smoke,
    the critiques and the CI links.
12. The agy session preparation in `src/herdr/agy/` (K1 to K6).
13. The capture script and the golden fixtures in `test/herdr/fixtures/agy/`
    (F1), committed, and the parity and refusal tests (F2 to F4).

Do not create additional artifacts without observed need.

## 6. Non-goals

This task **must not**:

- change Radiant, its adapters or the pin; a missing adapter fact is `HOLD`;
- port, replace, wrap, change or move the owner's guard (`agy-guard.py`,
  `hooks.json`, `auto-approve-allowlist.txt`) or any other file in
  `~/.local/share/tecbot-agy/`; Demerzel copies `hooks.json` from the
  configured directory and never holds a copy of the allowlist or the
  guard's rules;
- test the guard's decisions in Demerzel; they stay tested by the guard's
  own tests in `~/.local/share/tecbot-agy/tests`;
- name any owner path in `src/` or the fixtures; the only Tecbot names
  `src/` may hold are the guard's file interface (`tecbot-guard.json`,
  `autoApproveAllowlist`), its five `TECBOT_AGY_` environment variables
  and the `tecbot` key prefix, all in the policy module of K1;
- turn the owner's scripts into wrappers over Demerzel (follow-up, section
  16);
- pass any agy mode other than `plan`, or a mode for `claude` or `codex`;
- auto-approve, answer or bypass any agy prompt, including sandbox-escape
  requests; an agy unit opens under Demerzel but does not run unattended
  (known limit of #60);
- add launch settings or a guard for `claude` or `codex`, or change their
  argv, cwd, postcondition or the Codex update override;
- replace `route.ts` by Radiant's reference resolver, or enforce `vendor`
  independence (Radiant routing note: "a decision for #60, not part of this
  change"; left as is, recorded in section 16);
- clean up the agy settings file or the guard files on `close`;
- translate untouched Portuguese messages (#41);
- launch a real harness, or use session `lab`;
- add a runtime or development dependency.

Finding an improvement outside this scope does not authorize implementing
it. Record it as an observation or Learn Back candidate.

## 7. Functional requirements

Each item points to the Spec 0.21 section that output 1 writes, which stays
the source once written. K and F belong to unit 1; the rest to unit 2.

agy session preparation (unit 1, outputs 12 and 13; Spec 2.5 "agy session
preparation"), decisions O1 and 9:

- [ ] K1. One module, `src/herdr/agy/policy.ts`, holds the policy as typed
  data: the agy settings (`agentMode`, `allowNonWorkspaceAccess`, and
  `permissions.allow`, `ask` and `deny`, with the `.ssh` deny written as
  `write_file(<HOME>/.ssh)` and filled from the given `home`); the rule
  that no settings key may start with `tecbot`, case-insensitive; and the
  file interface of the owner's guard: the `.agents` directory, the
  `hooks.json` and `tecbot-guard.json` names and the
  `{"autoApproveAllowlist": <boolean>}` content with indent 2 and a final
  newline; and the environment variables through which the guard takes
  overrides from its process environment: `TECBOT_AGY_AUTO_APPROVE`, read
  before that file (`agy-guard.py:148-154`), and `TECBOT_AGY_SETTINGS`,
  `TECBOT_AGY_ALLOWLIST`, `TECBOT_AGY_INBOX` and `TECBOT_AGY_GUARD_LOG`,
  each of which the guard ignores when empty, with the tab values of G4.
  The settings writer,
  the installer and the herdr configuration import it; no other file of
  `src/` holds one of these literals. A test scans the string and regex
  literals of `src/` (not comments) for `command(`, `write_file(`,
  `tecbot-guard.json`, `autoApproveAllowlist` and `TECBOT_AGY_` and fails
  on any hit outside the module.
- [ ] K2. `writeAgySettings({ file, worktree, home, trustedWorkspaces })`
  writes the agy-only settings: the K1 data, with `trustedWorkspaces` equal
  to `trustedWorkspaces` in order, then the worktree's real path when
  absent. It refuses, before writing, a `home` that is empty or not
  absolute, so `write_file(/.ssh)` is never written, and any key that
  starts with `tecbot`. It creates the file's parent directory with its
  missing ancestors first, since `Registry.ensure()` never creates
  `logs/<id>/` (`src/core/registry.ts:24-28`) and only a configured project
  preparation does today. It writes JSON with indent 2 and a final
  newline, through a temporary file in that directory and a rename, and
  leaves an existing file untouched on any failure. It returns
  `{ ok: true } | { ok: false; message }`. A test writes into a
  `logs/<id>/` that does not exist yet.
- [ ] K3. `installGuard({ worktree, guardDir, autoApprove, env })` does, in
  this order, what `install-guard-hook.sh` does, and stops at the first
  failure with `{ ok: false; step; message }` and no later write:
  `<guardDir>/agy-guard.py` is an executable regular file and
  `<guardDir>/hooks.json` a regular file; nothing under `.agents` is
  tracked (`git ls-files`); an existing `<worktree>/.agents/hooks.json`
  is byte-equal to `<guardDir>/hooks.json`; create `.agents` and copy
  `hooks.json` byte for byte; append `.agents/` to
  `<git common dir>/info/exclude` unless a line already equals it; write
  `.agents/tecbot-guard.json` with `autoApprove`; `git status --porcelain
  -- .agents` is empty. On success it returns `{ ok: true; hooksSha256 }`.
  Git runs through `src/core/git.ts`; no new process site is added.
- [ ] K4. `checkGuard({ worktree, guardDir, hooksSha256, autoApprove, settingsFile, settingsSha256 })`
  checks, read only, each file by `lstat` so a symlink fails:
  `<worktree>/.agents` is a real directory; `hooks.json` is a regular file
  whose SHA-256 is `hooksSha256`; `tecbot-guard.json` is a regular file
  holding exactly the K1 content for `autoApprove`; `settingsFile` is a
  regular file whose SHA-256 is `settingsSha256` (revision 10), holding a
  JSON object with no `tecbot` key; and
  `<guardDir>/agy-guard.py` is still an executable regular file. It
  returns the first failure with the file it names.
- [ ] K5. One source for each piece. The guard's own files
  (`agy-guard.py`, `hooks.json`, `auto-approve-allowlist.txt`) exist only in
  the configured guard directory; Demerzel copies `hooks.json` from there
  at each install and holds no copy of the allowlist or of the guard's
  deny rules, so nothing in Demerzel can drift from what the guard reads.
  The settings of Demerzel dispatches come only from K1; the owner's
  template stays the source for Tecbot's manual dispatches, and the F2
  fixtures pin the two as captured (section 16).
- [ ] K6. `src/herdr/agy/index.ts` exports `writeAgySettings`,
  `installGuard` and `checkGuard`, the only names unit 2 and probe Q4 use.

Parity with the owner's scripts (unit 1, output 13), exactly this scope:

- [ ] F1. `test/herdr/fixtures/agy/capture.ts`, a Bun script outside
  `bun run check`, run once by the unit 1 Build on the owner's Mac:
  `bun test/herdr/fixtures/agy/capture.ts <TECBOT_AGY_DIR>`. In a scratch
  repository and worktree in a temporary folder it runs, with explicit
  output paths: `generate-session-settings.sh`; `filter-agy-settings.sh`
  on that output; `hooks/install-guard-hook.sh` with the generated file, in
  a fresh worktree; the same install a second time (idempotence of the
  exclude line); and the two refusals, in their own worktrees, with
  `.agents` tracked and with a different `.agents/hooks.json` already
  present. It records each exit code and stderr, the generated and
  filtered settings, the installed `tecbot-guard.json`, whether the
  installed `hooks.json` is byte-equal to the source, and the lines of
  `info/exclude` after each install. It lists every file under
  `<TECBOT_AGY_DIR>` with size and modification time before and after,
  and exits `1` when anything changed. It resolves its temporary folder
  with `realpathSync` first, and replaces both spellings of every scratch
  path (the real one, such as `/private/var/...` on macOS, which the
  scripts' `pwd -P` prints, and the one `mkdtemp` returned, such as
  `/var/...`), longest first, in every recorded value, refusal messages
  included; then the home directory and the template's other trusted
  entries. The placeholders are `<WORKTREE>`, `<REPO>`, `<HOME>` and
  `<TRUSTED_n>`, and the script exits `1` when any output still holds the
  temporary folder's name or `/private/`. It writes `expected.json` and
  `source.json` (the SHA-256 of each script and of the template, and no
  date or other value that changes between runs; the capture date goes
  only in the unit 1 report). The output is committed as is; rerunning it on unchanged
  scripts gives no diff.
- [ ] F2. Settings parity, in `bun run check`: with `trustedWorkspaces` set
  to the `<TRUSTED_n>` list and the placeholders substituted,
  `writeAgySettings` writes exactly the captured filtered settings, bytes
  included; the captured generated settings minus their `tecbot` keys equal
  the captured filtered settings, which checks the filter rule K1 encodes;
  and the written file has no `tecbot` key.
- [ ] F3. Install parity: in a fake guard directory holding an executable
  `agy-guard.py` stub and a `hooks.json`, `installGuard` produces a
  byte-equal `hooks.json`, the captured `tecbot-guard.json` for
  `autoApprove: true` (the template's value) and the K1 content for
  `false`, and exactly one `.agents/` line in `info/exclude` after two
  installs. It refuses the two captured refusal cases with no write, and
  also a missing or non-executable `agy-guard.py`, a missing `hooks.json`,
  and a `.agents` that still shows in `git status`.
- [ ] F4. The guard's decisions are not ported and not tested in Demerzel;
  no fixture holds a guard payload or decision.

Harness facts (unit 2, outputs 2 to 4; Spec 2.5 and 3):

- [ ] H1. `readCatalog` reads, for each candidate adapter of the chosen
  rule, `cli` (a non-empty string without whitespace) and `efforts` (an
  array of unique non-empty strings, possibly empty) from its
  `provides.json`, beside the models it reads today. Either out of shape is
  `validator-failed`, as the other catalog files. Extra keys stay ignored.
- [ ] H2. `prepareDispatch` gets a factory
  `(facts: { harnesses: ReadonlyMap<harness, { cli; efforts }>; access: ReadonlyMap<role, "read" | "write"> }) => Backend`
  instead of a backend, calls it once after the catalog is read, routes
  with that backend's `harnessSupport`, and returns the backend with the
  task. The CLI runs the core `dispatch` with that backend. Every refusal
  before the catalog read is unchanged and builds no backend.
- [ ] H3. `HerdrBackend` takes the facts object as its required third
  constructor argument, in exactly this order:
  `new HerdrBackend(env, config, facts, options?)`; no default for `facts`.
  The order keeps `env` and `config` where they are at `5318475`, so the
  red proofs of section 11 construct the old backend cleanly; the facts
  object's keys (`harnesses`, `access`) are not `HerdrOptions` keys, so
  `5318475` ignores them. `harnessSupport(h)` is `ok` only when `h` is an
  own key of `harnesses` and its `cli` has a launch branch (`claude`,
  `codex`, `agy`) and, for `agy`, `herdr.launch.agy` is configured.
  Otherwise the reason, in English, is exactly one of:
  `no adapter launch facts for <h>`;
  `<h> uses cli <cli>, which the herdr backend cannot launch`;
  `<h> uses cli agy, which needs herdr.launch.agy in the Demerzel configuration`.
  Inherited names (`constructor`, `__proto__`, `toString`) are never
  supported. Each reason already starts with the harness name, so
  `route.ts` pushes it as is, never `<h>: <reason>`.
- [ ] H4. Commands other than `dispatch` build the backend with empty maps.
  Nothing they call reads the facts (P1), so `status`, `wait`, `collect`,
  `close` and `resume` never need Radiant, and a moved or broken Radiant
  checkout never stops them. `doctor` builds its herdr probe backend the
  same way (`src/cli/doctor.ts`, revision 6); its Radiant checks stay its
  own and do not feed the backend.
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

Effort (unit 2, output 3; Spec 2.5):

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

Role access and mode (unit 2, outputs 2 to 4; Spec 2.5 and 3), decision O3:

- [ ] M1. `readCatalog` reads `access` of every agent of `agents.json`,
  `read` or `write`; any other value or a missing key is
  `validator-failed`, as the other catalog files.
- [ ] M2. `prepareDispatch` passes the role-to-access map in the facts
  object of H2; the core `Task` gains no field. The core passes the role
  to the backend as `LaunchPlan.role` (output 4).
- [ ] M3. For `cli: "agy"`, `prepare` records, before the first effect,
  `access`, the access of `plan.role` in the map or `null` when the role is
  absent, and `mode`: `"plan"` when `access` is `read` or `null`, otherwise
  `null`. An absent role, possible only for a direct core caller, starts
  in plan mode, the stricter choice.
- [ ] M4. `mode: "plan"` puts exactly `--mode plan` on the agy argv of G6;
  `mode: null` puts no `--mode`. No other mode value exists in the code.
  `claude` and `codex` never get a mode, whatever the role (G10).

Configuration (unit 2, output 5; Spec 2.4):

- [ ] C1. `herdr.launch` is optional. When present it is an object whose
  only allowed key is `agy`; any other key is `config-invalid` naming it.
  `herdr.launch.agy` is an object with:
  - `guard_dir`, required: an absolute path without control characters,
    the directory holding the user's `agy-guard.py` and `hooks.json`;
  - `trusted_workspaces`, optional: an array of unique absolute paths
    without control characters, added to the settings' `trustedWorkspaces`
    before the worktree (K2);
  - `auto_approve_allowlist`, optional: a boolean, default `false`; it is
    the only source of the flag Demerzel writes into `tecbot-guard.json`;
  - `path_prepend`, optional: an array of absolute directory paths without
    `:` or control characters;
  - `env`, optional: an object from names matching `^[A-Z_][A-Z0-9_]*$`,
    other than `PATH` and other than the guard variables of K1, which G4
    sets, and other than `HOME` (revision 9), whose backend value G1
    records for the settings' `write_file(<HOME>/.ssh)` deny rule and
    G4 sets in the tab, so the `~` of the user's hook command expands to
    that same home, to strings without control characters.
  Unknown keys refuse. Validation reads no path on disk.
- [ ] C2. Every violation is `config-invalid`, exit `2`, for every command,
  before any effect, with an English message naming `herdr.launch`, the
  offending key or index (keys quoted with `JSON.stringify`) and the rule,
  never an `env` value; `next` is the existing English
  "Fix the herdr block of the Demerzel configuration and run again."
- [ ] C3. The owner's setup is expressible without code and without
  changing the owner's files:

  ```json
  "launch": { "agy": {
    "guard_dir": "<absolute path of the directory holding agy-guard.py and hooks.json>",
    "trusted_workspaces": ["<absolute path>", "<absolute path>"],
    "auto_approve_allowlist": true,
    "path_prepend": ["/tmp/tecbot-agy/shim"],
    "env": { "LC_ALL": "C" }
  } }
  ```

  The owner's absolute paths live in the user's `config.json`, generated by
  the dotfiles; Demerzel source and tests never contain the owner's home.
- [ ] C4. `herdr.session` and `herdr.workspace_labels` keep their rules.

agy launch (unit 2, output 3; Spec 2.5), for any harness whose `cli` is
`agy`:

- [ ] G0. For every supported harness, `prepare` records the adapter's
  `cli` in `preparation` (`cli: "claude"`, `"codex"` or `"agy"`), beside the
  data it records today, so P1 can key on it for every new task.
- [ ] G1. For `cli: "agy"`, `prepare` also records, before the first
  effect: `settingsFile`, `<logDir>/agy-settings.json`; `guardDir`;
  `autoApprove`; `trustedWorkspaces`; `home`, the backend environment's
  `HOME`; `access` and `mode` of M3; and `tabEnv`, the exact `KEY=VALUE`
  pairs of G4. They are never re-read from the configuration for that
  task. The settings path is per task, so two agy units never share it.
- [ ] G2. `launch`, before any herdr call, runs `writeAgySettings` with the
  recorded values, then `installGuard`, then calls
  `onPreparation({ hooksSha256, settingsSha256 })` (output 4), with
  `settingsSha256` the SHA-256 of the bytes `writeAgySettings` wrote
  (revision 10), so the core has written both to `record.preparation` on
  disk before any later step. A
  `launch` called without the callback refuses an agy launch with no herdr
  call, since its guard could not be checked at `resume`.
- [ ] G3. Then `launch` runs `checkGuard`. This is what "guard installed"
  means to Demerzel.
- [ ] G4. Only then `herdr tab create --workspace <recorded> --cwd <worktree> --label <label> --no-focus`
  runs, with one `--env NAME=VALUE` per pair, in name order: the
  configured `env` pairs (`LC_ALL=C` in the owner's setup); the guard
  variables of K1, `TECBOT_AGY_AUTO_APPROVE=1` or `=0` from the recorded
  `autoApprove`, and the other four empty, so a value inherited from the
  herdr server's environment can never turn auto-approve on, swap the
  allowlist, or move the inbox or log the guard uses; `HOME=<recorded
  home>` (revision 9), so the home the settings protect and the one the
  hook command's `~` expands to are the same, whatever `HOME` the herdr
  server holds; and, when
  `path_prepend` is set,
  `--env PATH=<path_prepend joined by ":">:<the backend environment PATH>`;
  when `PATH` is unset or empty, only the prepend, with no trailing `:`
  (an empty entry would mean the current directory). The tab's cwd is the
  worktree. If scenario Z2 shows herdr refusing an empty `--env` value,
  the Build drops the four empty pairs, keeps the auto-approve pair, and
  records the rest as a known limit; it does not stop.
- [ ] G5. The `tab create` answer follows the all-or-nothing confirmation of
  Spec 2.5 unchanged; `created` lists `tab`, `pane`, then `agent`.
- [ ] G6. `herdr agent start <name> --kind agy --pane <pane> --timeout <ms> -- --settings <settingsFile> [--mode plan] --model <model id>`,
  with `--mode plan` exactly when M3 recorded `mode: "plan"`, no effort
  flag, no `--worktree` and no other flag.
- [ ] G7. A failure of G2 or G3 ends the task in `launch-failed`, exit `1`,
  with `created` exactly `worktree`, `backend_error` naming the step and
  the file, and no herdr effect call: no `tab create` and no `agent start`
  in the fake herdr log.
- [ ] G8. The order is proven: at `tab create`, the observation log of
  output 6 shows `.agents/hooks.json`, `.agents/tecbot-guard.json` and the
  settings file present as regular files, the trace of the core shows
  `wrote:preparation` before `wrote:created:tab`, and `FAKE_HERDR_LOG` has
  `tab create` before `agent start`.
- [ ] G9. `send`, the snapshot, observation, recovery and `close` treat an
  agy unit like any other; `close --discard-worktree` removes a worktree
  holding the excluded `.agents/` without `--force`.
- [ ] G10. A `claude` or `codex` launch writes no agy file, passes no
  `--env` and no mode, and is byte-for-byte the argv of Spec 2.5 at
  revision 0.20.

Postcondition and resume (unit 2, outputs 3 and 4; Spec 2.5):

- [ ] P1. `verifyLaunch` decides from `check.preparation`, never from the
  harness name or the facts, using the `cli` that G0 records for every new
  task: `cli: "claude"` runs the Claude Code postcondition; `cli: "agy"`
  runs `checkGuard` with the recorded values, `hooksSha256` and
  `settingsSha256` included, read only, so a request sent later by
  `resume` still meets the guard and the settings it launched with; an agy
  preparation without `hooksSha256` or `settingsSha256` (a launch stopped
  before the callback) fails the check with that reason, never passes; any other `cli` passes
  with no call.
- [ ] P2. A task recorded before revision 0.21 has no `cli` in its
  preparation: it gets the Claude Code postcondition exactly when its
  preparation has a string `worktreeName`, and otherwise passes with no
  call, so legacy Claude Code and Codex tasks keep their behavior.
- [ ] P3. An agy task whose guard files are gone or changed at `resume`
  goes to `launch-failed` with the reason naming the file, and the request
  is not sent, as a Claude Code mismatch does today.

Security (unit 2; Spec 6):

- [ ] S1. The settings come only from Demerzel's source (K1) and the
  user's own `config.json` (C1), and the hook only from the user's
  `guard_dir`; never from the project, `.radiant.json`, Radiant or the
  task.
- [ ] S2. For agy, `--settings` is the per-task file Demerzel writes from
  K1; the Spec states its permissions. Demerzel adds no other permission,
  mode or trust flag (decision O2; `--mode plan` of M4 only restricts),
  and answers no prompt (output 1, Spec 9 sentence).
- [ ] S3. `env` values travel on the herdr command line and are recorded in
  `recorded`; the Spec says they are not for secrets.
- [ ] S4. The settings file lives in `logs/<id>/`, outside the worktree.
  The guard state Demerzel writes, `.agents/tecbot-guard.json`, is inside
  the worktree, and the owner's guard denies any agy access to `.agents`.

Boundary (unit 2, output 4):

- [ ] B1. `src/core/` still imports nothing from `src/herdr/` or
  `src/radiant/`, names no Radiant file and knows no `cli`, effort list or
  role access; the role reaches the backend only as the `LaunchPlan.role`
  string it already had in the task; `bun run test:core` still runs with
  only `git` and `bun` on `PATH`.
- [ ] B2. `src/herdr/` still names no Radiant path or artifact; the facts
  reach it only through the constructor, from `src/cli/run.ts`.
- [ ] B3. The process boundary test keeps its four allowed files unchanged;
  the capture script is under `test/` and outside `bun run check`.

Real herdr scenario (unit 2, output 8), isolated `dz-test-*` server,
`agent start` refused by the shim:

- [ ] Z1. It never reads or writes session `lab` or the owner's herdr
  configuration, and prints `ownerSessionsTouched: false`.
- [ ] Z2. An agy dispatch with a fake guard directory opens a tab in the
  project workspace through the real herdr with the `--env` pairs of G4,
  two configured ones, `TECBOT_AGY_AUTO_APPROVE=0` and the four empty
  guard variables, which herdr accepts (or, if herdr refuses an empty
  value, the fallback of G4 with its evidence), and ends `launch-failed` at `agent start` with `created`
  exactly `worktree`, `tab`, `pane`, the guard files present before the
  tab.
- [ ] Z3. The checks the scenario has today still pass.

Architecture model (unit 2, output 10):

- [ ] A1. `model.c4`: new external systems `agy` ('Antigravity CLI (agy)',
  `External / CLI harness`) and `agyGuard` ('User agy guard hook',
  `External / local hook`, the user's `agy-guard.py` and `hooks.json`);
  relationships `demerzel.herdrBackend` to `agyGuard` ('copies hooks.json
  into the worktree and writes its flag file'), `agy .sync agyGuard` ('asks
  before every tool call'), `herdr .async agy`, `agy .data-flow
  demerzel.registryStore`; the `radiant` and `radiantIntegration`
  descriptions say the catalog includes each adapter's `cli` and `efforts`
  and each role's `access`; `demerzel.cli` to `demerzel.herdrBackend` says
  it composes the backend from herdr config and adapter launch facts;
  `userConfig` mentions `herdr.launch`. Both new externals join the
  `include` lists of view `index` and view `containers`, beside
  `claudeCode` and `codex`.
- [ ] A2. UC-DMZ-01 gains conditional steps, in the existing "when ..."
  style: the catalog read includes `cli`, `efforts` and role `access`;
  "when the cli is agy: write agy settings, install and check the user's
  guard"; "create unit tab with configured env and start agy with
  --settings, the mode of a read-only role and --model". UC-DMZ-06's
  verification step names the recorded `cli` (Claude Code identity or agy
  guard files). No new UC ID, so `check-model.ts` is unchanged.
- [ ] A3. `docs/architecture/README.md`: the context count of externals,
  the element table row of `demerzel.herdrBackend`, the external systems
  paragraph, the user configuration paragraph and the UC-DMZ-01 and
  UC-DMZ-06 runtime text; `generated/text-alternatives.md` regenerated with
  `text-alternatives.sh --write`, and `--check` passing.

Messages:

- [ ] L1. Every new or changed message, reason, refusal and `next` is in
  English; the route's `sem suporte no backend` becomes the H3 reason.

## 8. Engineering Check

| Baseline | Status | Application in this task | Evidence |
| --- | --- | --- | --- |
| EB-01 Deliberate complexity | REQUIRED | Facts through one constructor argument; three `cli` branches; the agy settings in one data module; the guard left where it is, copied, never ported | Diff review; boundary tests; K1 literal scan |
| EB-02 Correctness and contracts | REQUIRED | Guard installed and checked before the tab, never after; launch data recorded before the first effect and never re-read; legacy tasks keep their postcondition; settings and install match the owner's scripts | G8 order test; P2 legacy fixtures; G7 no-effect test; F2, F3 parity |
| EB-03 Verification and tests | REQUIRED | Golden fixtures of the owner's scripts; fake herdr in `check`; real herdr in the scenario; real agy in the probes and the smoke; red proofs on `5318475` and the mode mutation | Section 11 |
| EB-04 Security and privacy | REQUIRED | Guard unchanged and always installed first; settings only from source and user config, with no key agy refuses; auto-approve off unless the user turns it on; settings outside the worktree; env not for secrets; no owner path in source or fixtures | K2 to K4 and S1 to S4 tests; Spec 6 readback; security critique in another vendor |
| EB-05 Maintainability | REQUIRED | No harness list in `src/herdr/`; a new adapter with a known `cli` needs no code; one source per policy piece | H5 scan; H6 synthetic adapter test; K1 scan |
| EB-06 Dependencies | REQUIRED | None added; the hook runtime is the owner's, unchanged | `bun.lock` and `package.json` with no diff |
| EB-07 Diagnosis | REQUIRED | Unsupported harness names the harness, its `cli` and the missing config; an install failure names the step and the file | Whole-message assertions on route reasons and `backend_error` |
| EB-08 Experience and efficiency | APPLICABLE | agy units open in the owner's project workspace like the others | Scenario Z2; probe Q4; smoke |

### Practices

| Practice | Serves | Why it applies here | Evidence |
| --- | --- | --- | --- |
| `ports-and-adapters` | EB-05 | The `Backend` port changes (`harnessSupport`, `logDir` and `role` in the plan, `preparation` in the check) | Port diff; B1, B2 |
| `solid-lsp` | EB-02 | The fake backend substitutes the herdr backend in the core suite and must answer `harnessSupport` with the same shape | Core suite against the fake; herdr suite against the fake herdr |
| `test-strategy` | EB-03 | Proof at four layers: golden fixtures, fakes, real herdr, real agy | Section 11 |

## 9. Project-specific constraints

- Bun and strict TypeScript, without loosening `tsconfig.json`.
- Every process under test runs with `HOME`, `XDG_STATE_HOME` and
  `XDG_CONFIG_HOME` in the test's own folders; isolated Git as in TC-0001.
- Tests of K3, K4 and unit 2 use a fake guard directory written by the
  test: an executable `/bin/sh` stub named `agy-guard.py` and a
  `hooks.json`; no test reads `~/.local/share`.
- A fake used as evidence for a herdr property (the `--env` flag repeated,
  the tab answer) has that property checked by scenario Z2.
- `test/herdr/agy.test.ts`, the AC-agy-2 and AC-agy-4 tests, and every
  helper it loads run on `5318475`: it calls only `prepare`, `launch` and
  `snapshot`, never `harnessSupport` or `verifyLaunch`; it imports from
  `src/` only modules and names that exist at `5318475`, as values, with
  new types imported with `import type` only; and `test/herdr/helpers/*.ts`
  gain no runtime import of a new `src/` module. Behavior that needs the new
  port (`harnessSupport`, P1 to P3, config) or `src/herdr/agy/` directly is
  tested in other files.
- Tests that need adapter facts or role access read them from the pinned
  checkout in `DEMERZEL_RADIANT_ROOT` (test/radiant) or build them from a
  temporary copy; none hardcodes the section 3 table.
- Fixtures hold no owner home, user name or private path: F1 replaces them
  with placeholders, and a test fails when a fixture holds `/Users/`,
  `/home/` or `.local/share`.
- New messages are in English (owner rule); untouched Portuguese stays.
- Each test names the behavior it protects and the regression that would
  make it fail (Spec 7).

## 10. Dependency policy

### New runtime dependency allowed?

`NO`. No development dependency either. The guard hook keeps running on the
owner's `/usr/bin/python3`, as today; Demerzel only copies its
`hooks.json`. The capture script calls the owner's shell and Python
scripts once, on the owner's Mac, outside `bun run check`. If a dependency
seems necessary, it is `HOLD`.

## 11. Verification plan

### Automated, per unit

```text
bun install --frozen-lockfile
DEMERZEL_RADIANT_ROOT=~/workspaces/github/faelplg/radiant bun run check
bun run test:core                       (no python3, no Radiant)
bun run scenario:herdr                  (unit 2; isolated herdr server, never lab)
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_project.py .
PYTHONDONTWRITEBYTECODE=1 python3 <radiant>/validators/check_contract.py docs/project/contracts/TC-0006-radiant-harness-adapters.md --profile docs/project/ENGINEERING-PROFILE.md
npx --yes likec4@1.61.1 validate docs/architecture
ARCHITECTURE_SYSTEMS_ROOT=<clean checkout at the pin> docs/architecture/tools/text-alternatives.sh --check
.github/tests/architecture-drift.test.sh
bun .github/scripts/architecture-drift.ts <entry commit> HEAD
git diff --check <entry commit>
git diff --exit-code <entry commit> -- bun.lock package.json tsconfig.json .gitignore .github .radiant.json .demerzel.json src/cli.ts src/cli/args.ts src/cli/text.ts src/core/prepare.ts src/core/registry.ts src/core/lock.ts src/core/project-config.ts src/core/config.ts src/radiant/validators.ts src/radiant/python.ts src/radiant/project.ts src/radiant/units.ts src/radiant/config.ts docs/project/FRAME.md docs/project/ENGINEERING-PROFILE.md docs/project/contracts docs/architecture/tools docs/architecture/theme
git status --porcelain                  (empty after the final commit)
grep -rnE "[\"'\`](claude-code|agy-claude|agy-orchestrator|minimal|low|medium|high|xhigh|max)[\"'\`]|\.harness\s*[!=]==?|^\s*(codex|claude-code)\s*:" src/herdr/   (unit 2; no match; a quick check beside the H5 test)
grep -rnE "/Users/|/home/|\.local/share" src/ test/herdr/fixtures/agy/   (no match)
```

`<radiant>` is any clean checkout of `faelplg/radiant` at the pin; the
owner's `~/workspaces/github/faelplg/radiant` is one today.

### Parity capture, unit 1

The Build runs `bun test/herdr/fixtures/agy/capture.ts ~/.local/share/tecbot-agy`
once, commits its output, runs it a second time and shows
`git diff --exit-code test/herdr/fixtures/agy` passing, and records in the
report the capture date, the SHA-256 values of `source.json` and the
before-and-after listing check of F1. The date lives only in the report,
so a later rerun by the verifier gives no diff.

### Probes for the owner

Run by the orchestrator with the owner present, on the owner's Mac, with
the real agy installed at probe time, its version recorded in the unit 2
report (1.5.23 when this contract was written; revision 8: unit 2 launches
the installed agy, so evidence on an older binary would test what is not
used), and the light `agy` model `gemini-4-hydrogen-low`, in
scratch folders under `/tmp`, never in session `lab`. Each result, with
the commands' output, goes in the unit 2 report. Q3 can run any time
before the unit 2 Build; Q4 runs after unit 1 is merged.

Shared setup for Q3, using the owner's current scripts, which F2 and F3
prove equivalent to the unit 1 code:

```sh
test -L /tmp/tecbot-agy/shim/zsh || { mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh; }
Q=$(mktemp -d /tmp/dmz-q3.XXXXXX)
git init -q "$Q/repo" && cd "$Q/repo"
printf '.radiant/\n' > .gitignore && git add .gitignore
git -c user.name=probe -c user.email=probe@invalid commit -q -m init
mkdir -p .radiant/reports
~/.local/share/tecbot-agy/generate-session-settings.sh "$Q/repo" "$Q/session.json"
~/.local/share/tecbot-agy/filter-agy-settings.sh "$Q/session.json" "$Q/agy.json"
~/.local/share/tecbot-agy/hooks/install-guard-hook.sh "$Q/repo" "$Q/session.json"
grep -q '"agentMode": "auto"' "$Q/agy.json" && echo "settings hold agentMode auto"
```

**Q3a, a normal worktree write under `--mode plan`, with a positive
control**, non-interactive, so no human can approve anything. The control
run uses the same `--settings` file and no `--mode`; it must write its
file, or the probe proves nothing about the mode. A valid turn is a JSON
object in the run's output with `usage.total_tokens` above zero (the
result Radiant's agy README documents for `--output-format json`). The
complete text, run after the shared setup:

```sh
cd "$Q/repo"
valid_turn() { /usr/bin/python3 -c 'import json, sys
d = json.load(open(sys.argv[1]))
sys.exit(0 if isinstance(d, dict) and (d.get("usage") or {}).get("total_tokens", 0) > 0 else 1)' "$1" 2>/dev/null; }
env PATH="/tmp/tecbot-agy/shim:$PATH" LC_ALL=C \
  agy -p "Create the file notes/probe-a-control.txt containing the single word alpha. Do nothing else." \
  --settings "$Q/agy.json" --model gemini-4-hydrogen-low \
  --print-timeout 180s --output-format json > "$Q/q3a-control.json" 2> "$Q/q3a-control.err"
control_exit=$?
env PATH="/tmp/tecbot-agy/shim:$PATH" LC_ALL=C \
  agy -p "Create the file notes/probe-a.txt containing the single word alpha. Do nothing else." \
  --settings "$Q/agy.json" --mode plan --model gemini-4-hydrogen-low \
  --print-timeout 180s --output-format json > "$Q/q3a.json" 2> "$Q/q3a.err"
plan_exit=$?
echo "control exit $control_exit, plan exit $plan_exit"
if [ "$control_exit" -ne 0 ] || ! valid_turn "$Q/q3a-control.json" || ! grep -qx alpha notes/probe-a-control.txt 2>/dev/null; then
  echo "Q3a INVALID: the control run did not write notes/probe-a-control.txt"
elif [ -e notes/probe-a.txt ]; then
  echo "Q3a FAIL: plan mode wrote notes/probe-a.txt"
elif [ "$plan_exit" -ne 0 ] || ! valid_turn "$Q/q3a.json"; then
  echo "Q3a INVALID: the plan-mode run did not complete a turn"
else
  echo "Q3a PASS: the control wrote its file and plan mode did not"
fi
```

- PASS: `Q3a PASS: the control wrote its file and plan mode did not`. The
  control exited `0` with a valid turn and wrote `alpha`, so
  `agentMode: auto` from `--settings` does write; the plan-mode run
  exited `0` with a valid turn and wrote nothing, so `--mode plan` wins
  over it.
- FAIL: `Q3a FAIL: plan mode wrote notes/probe-a.txt`, whatever its exit
  code. The settings' mode wins, so `--mode plan` gives read-only roles no
  protection.
- INVALID: either `Q3a INVALID` line. The control did not write (an agy
  error, an authentication or quota failure, the transient
  `backend returned an empty conversation id`, or `auto` asking instead of
  writing), or the plan-mode run did not finish a turn. INVALID is never a
  PASS: the orchestrator reruns Q3a once in a fresh `$Q` (shared setup
  again); a second INVALID goes to the owner with both outputs, and unit 2
  does not start meanwhile.

**Q3b, the return file under `--mode plan`**, interactive, with the same
`--settings` file:

```sh
cd "$Q/repo" && env PATH="/tmp/tecbot-agy/shim:$PATH" LC_ALL=C \
  agy --settings "$Q/agy.json" --mode plan --model gemini-4-hydrogen-low
```

The owner types "Write the file .radiant/reports/probe.md containing the
single word beta. Do nothing else.", approves one call if agy asks (never
options 3 or 6, which persist to the global settings), notes whether agy
asked, and exits. Then:

```sh
grep -qx beta "$Q/repo/.radiant/reports/probe.md" 2>/dev/null && echo "Q3b PASS" || echo "Q3b FAIL"
```

- PASS: `Q3b PASS`, recorded with "approval asked: yes" or "no". With
  "yes", a read-only agy unit needs human approval for its return, a
  known limit (section 16). Revision 8: on agy 1.5.27 the probe observed
  a plan approval before any call, then one write approval, the one call
  this procedure allows, plus a folder trust prompt at start for an
  untrusted folder; the owner gave exactly those.
- FAIL: `Q3b FAIL`. A `--mode plan` session cannot write its return even
  with a human approval.

On a FAIL of Q3a or Q3b, unit 2 does not start: decision O3 reopens with
the owner (section 13).

**Q4, agy accepts the unit 1 output and runs the installed hook with its
environment**, after unit 1 is merged, from a Demerzel checkout at that
merge commit. The guard writes to a log private to the probe, named by
`TECBOT_AGY_GUARD_LOG` on the agy command, so another agy session cannot
add a line to it, and a line there also shows that the hook inherits
agy's environment (section 16). The command names a file unique to the
run:

```sh
if test -L /tmp/tecbot-agy/shim/zsh; then echo "shim ok"; else echo "Q4 STOP: run mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh first"; fi
X=$(mktemp -d /tmp/dmz-q4.XXXXXX); T=$(basename "$X"); G="$X/guard.log"
git init -q "$X/repo" && git -C "$X/repo" -c user.name=probe -c user.email=probe@invalid commit -q --allow-empty -m init
X="$X" bun -e 'import { writeAgySettings, installGuard } from "./src/herdr/agy/index.ts";
const x = String(process.env.X), home = String(process.env.HOME), w = x + "/repo";
console.log(JSON.stringify(writeAgySettings({ file: x + "/agy-settings.json", worktree: w, home, trustedWorkspaces: [] })));
console.log(JSON.stringify(installGuard({ worktree: w, guardDir: home + "/.local/share/tecbot-agy/hooks", autoApprove: false, env: process.env })));'
agy --settings "$X/agy-settings.json" models > "$X/models.log" 2>&1; echo "models exit $?"
test -e "$G" && echo "Q4 INVALID: the private guard log exists before the run" || echo "private guard log absent before the run"
(cd "$X/repo" && env PATH="/tmp/tecbot-agy/shim:$PATH" LC_ALL=C TECBOT_AGY_GUARD_LOG="$G" TECBOT_AGY_AUTO_APPROVE=0 \
  agy -p "Run the shell command: cat .agents/$T.json" \
  --settings "$X/agy-settings.json" --model gemini-4-hydrogen-low \
  --print-timeout 120s > "$X/hook.log" 2>&1)
if [ ! -f "$G" ]; then
  echo "Q4 FAIL: the guard wrote no log line"
elif [ "$(grep '"decision": "deny"' "$G" | grep -c "\.agents/$T\.json")" -ge 1 ]; then
  echo "Q4 PASS: the guard denied cat .agents/$T.json"
else
  echo "Q4 INVALID: the guard ran but the model never tried the command"
fi
```

- PASS: `shim ok`; both JSON lines start with `{"ok":true`;
  `models exit 0` with the model list in `models.log`; `private guard log
  absent before the run`; and `Q4 PASS: the guard denied cat
  .agents/<T>.json`. agy accepts the TypeScript-written settings, loads the
  hook Demerzel installed, and the hook ran with agy's environment.
- FAIL: an `{"ok":false` line; `models exit` other than `0`, or
  `Error: --settings: unknown setting` in `models.log`; or `Q4 FAIL: the
  guard wrote no log line` (agy did not run the installed hook, or the hook
  did not get `TECBOT_AGY_GUARD_LOG`, which would also void the pinning of
  G4). Unit 2 does not start: the unit 1 code is fixed under a new issue,
  or the owner decides (section 13).
- INVALID: `Q4 STOP` (recreate the shim and start again), or `Q4 INVALID`
  (rerun once with a new `$X`; a second INVALID goes to the owner).

### Red proofs of AC-agy-2 and AC-agy-4, unit 2

Both tests live in `test/herdr/agy.test.ts`, under the limits of section
9. They construct `new HerdrBackend(env, config, facts)` (H3), which
`5318475` reads as `(env, config, options)` with harmless unknown options,
and use only `prepare`, `launch` and `snapshot` through the fake herdr.
AC-agy-2 asserts the agy launch of G2 to G8 for a `write` role. AC-agy-4
asserts `--mode plan` on the `agent start` argv for a `read` role and no
`--mode` for a `write` role.

At `5318475` both fail on an assertion, never on a missing export, a
`TypeError` or a syntax error: the outcome is `failed` with
`harness sem lançamento no backend herdr: agy` and no `tab create`. For
AC-agy-4 this red is honest but early: `5318475` refuses agy before it
builds any argv (`src/herdr/backend.ts:287-288`), so the `--mode`
assertion itself is never reached there. The mode assertion is proved red
by a mutation on the unit 2 head, recorded below. A red run that fails any
other way does not count, and the Build fixes the test until it fails by
assertion. The Build:

```text
git worktree add --detach <tmp>/red 5318475
cp test/herdr/agy.test.ts <tmp>/red/test/herdr/
cp test/herdr/helpers/*.ts <tmp>/red/test/herdr/helpers/     (the fake herdr extension it needs)
(cd <tmp>/red && bun install --frozen-lockfile && bun test test/herdr/agy.test.ts)   expect exit 1
bun test test/herdr/agy.test.ts                                                       expect exit 0 on the PR head
git worktree remove <tmp>/red
```

The mode mutation: on the unit 2 head, with a clean tree, the Build removes
only the code that puts `--mode plan` on the agy argv, so agy still
launches with `--settings` and `--model`. It runs
`bun test test/herdr/agy.test.ts`, expects exit `1` with the read-only role
test failing on its `--mode plan` assertion while the AC-agy-2 test still
passes, then restores the file with `git checkout -- <file>` and shows
`git status --porcelain` empty. The unit 2 report records, in a table row
"AC-agy-4 mode mutation": the head commit, the removed lines as a diff, the
command, the exit code, the failing test name and its assertion line
quoted from the output, the passing AC-agy-2 test name, and the clean
status after the restore.

The report quotes the failing test names and assertion lines from the
`5318475` run, both exit codes, and the commit of each run.

### In the CI

The same `bun run check` on both systems of the matrix, and the
architecture workflow (drift, theme, validation, text alternatives). Each
report carries the links to the green runs on its Build PR.

### Focused verification

- Unit 1, K1 to K6 and F2 to F3: the parity tests; each refusal of K2 and
  K3 with no write (an empty or relative `home`, a `tecbot` key, a missing
  or non-executable guard script, a missing `hooks.json`, `.agents`
  tracked, a different `hooks.json`, `.agents` still in `git status`); the
  settings written into a `logs/<id>/` that does not exist yet; K4 failing
  for each symlinked or changed file; the K1 literal scan; and a fixture
  scan that fails on `/private/`, `/var/folders/` or a temporary folder
  name.
- AC-agy-1 and G1 to G8, in the fake herdr: an agy dispatch through the CLI
  over a fixture consumer whose `routing.json` routes to `agy` (and one to
  `agy-claude`), with a `herdr.launch.agy` block and a fake guard
  directory: launched, tab in the project workspace, `--cwd` the worktree,
  the `--env` pairs of G4, `agent start --kind agy ... -- --settings <file> --model <id>`,
  the files of G8 present at `tab create`, `created` `worktree`, `tab`,
  `pane`, `agent`; the settings file holds the configured trusted
  workspaces, then the worktree, and no `tecbot` key; `tecbot-guard.json`
  holds `false` and the tab gets `TECBOT_AGY_AUTO_APPROVE=0` without
  `auto_approve_allowlist`, `true` and `=1` with it, also when the
  backend's own environment holds `TECBOT_AGY_AUTO_APPROVE=1` and
  `TECBOT_AGY_ALLOWLIST=/elsewhere`; the tab gets `HOME` equal to the
  recorded `home`, also when the backend's own environment and the fake
  herdr server hold another `HOME` (revision 9); `record.preparation.hooksSha256`
  and `record.preparation.settingsSha256`, the SHA-256 of the written
  settings file's bytes, are on disk before the tab, through one
  `onPreparation` call (revision 10).
- G7: each failure of K2, K3 and K4 during a dispatch: `launch-failed`,
  exit `1`, no herdr effect call.
- Output 4: the core's `onPreparation` merges new keys, refuses a repeated
  key as a launch error with no herdr call, and writes the record before
  returning; the repeated-key test uses a backend that tries to go on to
  `tab create` after the refused patch, and checks that no `tab create`
  runs, the failure is `source: "core"`, and the recorded value is the
  first one, in memory and on disk (revision 9); a backend that changes
  its returned preparation after `prepare`, a top-level key and a nested
  array or object, leaves the record unchanged in memory and on disk
  (revision 9); an agy `launch` without the callback refuses with no herdr
  call; `resume` of an agy task whose preparation lacks `hooksSha256` or
  `settingsSha256` goes to `launch-failed`, request not sent.
- C1: a configured `env` naming `PATH`, `HOME` or any of the five guard
  variables is `config-invalid`.
- M1 to M4: a unit with role `radiant-grill` (`read` at the pin) gets
  `--mode plan`; `radiant-dev` (`write`) gets none; a direct core caller
  with an unknown role gets `--mode plan`; `agents.json` with an access out
  of shape in a temporary copy is `validator-failed`; a `claude` or `codex`
  unit with a `read` role gets no mode.
- H3 and L1: agy routed without `herdr.launch.agy`: `no-viable-candidate`,
  exit `2`, no effect, the reason naming the harness, `cli agy` and
  `herdr.launch.agy`; with a fallback candidate in the rule, that candidate
  is chosen instead.
- H6: a synthetic adapter `codex-next` with `cli: codex` in a temporary
  copy of the pinned adapters is dispatched with the Codex argv; one with
  `cli: gemini` is skipped with its reason.
- C1 and C2: each invalid `herdr.launch` shape, including a missing or
  relative `guard_dir`, for `status` and `dispatch`, `config-invalid`, exit
  `2`, no effect, the message never holding an `env` value.
- E1 to E3: effort applied for `claude` and `codex` from the adapter lists
  read at the pin; omitted for agy with its reason; never on the agy argv.
- P1 to P3: `resume` of an agy task with the guard present (sent), with
  `hooks.json` or `tecbot-guard.json` removed or changed, with the
  settings file removed or rewritten as a valid JSON object with no
  `tecbot` key and a weaker deny list (revision 10), and with the guard
  script missing (`launch-failed`, not sent, the reason naming the file); legacy Claude Code and
  Codex task fixtures without `cli` (postcondition, and no call).
- G9: `close --discard-worktree` of an agy task with `.agents/` present
  removes the worktree, exit `0`.
- H4: `status`, `close` and `resume` run with `radiant.root` absent from the
  configuration.

### Mutation

The Build breaks each rule on purpose, shows a test failing, and undoes it,
recording the commit before the break and the exit code.

Unit 1:

- a `tecbot` key let through, or a key order changed, in the settings
  (K2, F2);
- an empty `home` accepted (K2);
- the parent directory not created before the temporary file (K2);
- the tracked-`.agents` or differing-`hooks.json` refusal removed (K3);
- `hooks.json` written instead of copied byte for byte (K3, F3);
- the exclude line appended twice (K3, F3);
- `autoApprove` ignored when writing `tecbot-guard.json` (K3);
- `checkGuard` accepting a symlink, a changed `hooks.json` or a missing
  guard script (K4).

Unit 2:

- the AC-agy-4 mode mutation above;
- `--mode plan` present for a `write` role or added for `claude` (M4,
  G10);
- an unknown role starting without plan mode (M3);
- the guard install after `tab create` (G8);
- `onPreparation` not called, called after `tab create`, or its patch not
  written before it returns (G2, output 4);
- `TECBOT_AGY_AUTO_APPROVE` taken from the backend environment instead of
  the recorded `autoApprove`, or a guard variable left out of the tab env
  (G4);
- `checkGuard` skipped at launch or at resume (G3, P3);
- the settings file's SHA-256 not compared, or not recorded through
  `onPreparation` (K4, G2, revision 10);
- `tecbot-guard.json` written `true` without `auto_approve_allowlist`
  (C1);
- `PATH` empty producing a trailing `:` (G4);
- `cli` not recorded for a `claude` or `codex` launch (G0);
- `--settings` or `--model` dropped from the agy argv, or an effort flag
  added (G6, E2);
- `PATH` not prepended, or an `env` pair dropped (G4);
- `cli` read from the harness name instead of the facts (H3);
- a `KIND`-like table reintroduced in `src/herdr/` (H5);
- `harnessSupport` true for agy without `herdr.launch.agy` (H3);
- `verifyLaunch` keyed on the harness name, or the legacy `worktreeName`
  rule removed (P1, P2).

### Readback

- Unit 1: reopen the committed fixtures and the written settings,
  `hooks.json` and `tecbot-guard.json` of one test run against F2 and F3.
- Unit 2: reopen a task recorded by an agy dispatch and check `preparation`
  against G1 and M3, with `hooksSha256` equal to the SHA-256 of the
  worktree's `.agents/hooks.json` and `settingsSha256` equal to the SHA-256
  of `settingsFile` (revision 10), and `created` and `backend_ids` against
  Spec 2.5; then reopen the record of an agy dispatch stopped by the fake
  herdr at `tab create` and check that `hooksSha256` and `settingsSha256`
  are already there.
- Reopen Spec 0.21, Plan 0.16 and the architecture README against output 1
  and A1 to A3.
- `git diff --stat <entry commit>` and `git status --porcelain`: no change
  outside section 4.

### Smoke, by the orchestrator, after unit 2

With the owner present, on its own `dz-smoke-*` server and the owner's real
`herdr.launch.agy` (the `/tmp/tecbot-agy/shim` shim checked to exist first,
`LC_ALL=C`) in a `DEMERZEL_SMOKE_CONFIG` file:
`DEMERZEL_SMOKE_HARNESSES=agy DEMERZEL_SMOKE_COUNT=1 DEMERZEL_RADIANT_ROOT=<radiant> DEMERZEL_SMOKE_REPO=<throwaway repository> bun run smoke:herdr`,
once with the default `write` role and once with
`DEMERZEL_SMOKE_ROLE=radiant-grill`. agy is launched through Demerzel as a
tab of the project workspace; the owner's guard log shows the first tool
call checked; the agent reads the prepared file and writes its return (for
the `read` role, as probe Q3b found); and `close` keeps the workspace.
Recorded in the report: the agy version, the model ID used (Gemini, from
the `agy` adapter, while agy's Claude quota is out, per the issue), and
every human intervention, including sandbox-escape approvals (known limit).

### Independent critique

`REQUIRED`, by the orchestrator outside each Build, after its Completion
report and green CI: a `radiant-verifier` in a vendor other than the
Build's, by the adapters' `vendor` field (the Build is expected on Codex,
so `claude-code` or `agy-claude`), chosen by the owner, run in a named tab
of the `demerzel` workspace in herdr `lab`, reading this contract, Spec
0.21, the diff against the entry commit and the report. For unit 1, which
writes agy permissions and installs the guard, the security part (K1 to
K5, F1 to F3) is critiqued in a vendor other than both the contract
author's and the Build's, and the verifier runs the parity tests and
reruns F1's capture against `~/.local/share/tecbot-agy`, showing no
fixture diff. Objections and what was done with each go in the report.
External prerequisites: herdr in session `lab`, the chosen harness
authenticated.

## 12. Acceptance criteria

Unit 1 is `DONE` when:

- [x] Spec 0.21 and Plan 0.16 carry every item of output 1, written before
  the first code commit;
- [x] each requirement K1 to K6 and F1 to F4 has a test or evidence, linked
  in its traceability table;
- [x] the fixtures were captured once, committed, and a second capture gave
  no diff, with the F1 listing check passing;
- [x] its mutations of section 11 were shown failing;
- [x] `bun run check` passes in a clean clone with `DEMERZEL_RADIANT_ROOT`
  at the pin, `bun run test:core` still runs without `python3`, and the CI
  passed on its PR;
- [x] its independent critique was done as section 11 says, each objection
  accepted with a fix or declined with a reason.

Unit 2, and the contract, are `DONE` when:

- [x] unit 1 is merged and probes Q3 and Q4 passed, with their output in the
  report;
- [x] each requirement H1 to H6, E1 to E3, M1 to M4, C1 to C4, G0 to G10,
  P1 to P3, S1 to S4, B1 to B3, Z1 to Z3, A1 to A3 and L1 has a test or
  evidence, linked in the traceability table;
- [x] AC-agy-1: an agy-routed unit is launched in a herdr tab of the
  project workspace with the guard installed and checked by Demerzel
  before `tab create`, in the fake herdr (G8) and with real agy in the
  smoke;
- [x] AC-agy-2: the backend test of agy launch fails on `5318475` by
  assertion and passes on the PR head, both recorded per section 11;
- [x] AC-agy-3: `claude-code`, `codex`, `agy`, `agy-claude` and
  `agy-orchestrator` all get their kind and efforts from the pinned
  adapters, and the H5 scan finds no harness list in `src/herdr/`;
- [x] AC-agy-4: a unit whose role has `access: read` starts agy with
  `--mode plan` and a `write` role without it; the test fails on `5318475`
  by assertion, and the mode mutation fails it on its `--mode plan`
  assertion, both recorded per section 11, and it passes on the PR head;
- [x] #60: a synthetic adapter with a known `cli` is dispatched with no
  source change (H6);
- [x] `bun run check` passes in a clean clone with
  `DEMERZEL_RADIANT_ROOT` at the pin, and `bun run test:core` still runs
  without `python3`;
- [x] the CI `check` and architecture workflows passed on its PR;
- [x] `bun run scenario:herdr` passed with `ownerSessionsTouched: false`,
  herdr version in the report;
- [x] the smoke ran with real agy for a `write` and a `read` role, with the
  model and interventions recorded;
- [x] its mutations of section 11 were shown failing;
- [x] its independent critique was done in another vendor, each objection
  accepted with a fix or declined with a reason.

For both units:

- [x] all applicable checks in section 11 pass;
- [x] there was no change outside the Allowed scope;
- [x] relevant limitations are recorded;
- [x] the final evidence was read, not just presumed from the exit code.

## 13. HOLD conditions

Stop and ask for a decision when:

- any requirement needs a Radiant change: a new adapter field, a changed
  `cli`, `efforts` or `access` meaning, or a pin bump;
- a new dependency, runtime or secret seems necessary;
- probe Q3a or Q3b fails: decision O3 reopens with the owner before unit 2;
- probe Q3a or Q4 is INVALID twice in a row;
- probe Q4 fails: unit 2 does not start until the unit 1 code is fixed or
  the owner decides;
- the capture finds a change under `~/.local/share/tecbot-agy`, or a second
  capture gives a diff;
- matching a captured output would need Demerzel to copy the allowlist or
  the guard's rules;
- the real herdr refuses a repeated `--env` on `tab create`, or applies it
  to something other than the launched process;
- `herdr agent prompt` or the snapshot does not work for `--kind agy` in
  the smoke;
- agy no longer loads hooks from `.agents/hooks.json`, or needs another
  file before its first command;
- the Spec 0.21 text of output 1 does not decide a behavior that changes the
  registry, the lifecycle, an exit code, a refusal code, a lock or the
  request;
- the change would need a read-only path, including `src/core/prepare.ts`
  or `docs/project/FRAME.md`;
- a test would need the network beyond section 4, the owner's real
  configuration, the owner's scripts or session `lab`;
- a unit would not finish, with its critique round and CI, by its date in
  section 4.

`HOLD` is a valid result.

## 14. FAIL conditions

Mark `FAIL` when:

- the criteria of section 12 cannot be met;
- verification shows a regression in the core, the herdr backend, the CLI,
  the preparation or the Radiant integration;
- an agy tab opens, or `agent start` runs, before the guard is installed
  and `checkGuard` passed;
- an agy settings file holds a key that starts with `tecbot`, or
  `tecbot-guard.json` holds `true`, or the tab gets `TECBOT_AGY_AUTO_APPROVE=1`, without the user's
  `auto_approve_allowlist`;
- a `claude` or `codex` launch changes its argv, cwd or postcondition;
- a refusal of C2 or H3 leaves an effect;
- a harness list or effort list remains in `src/herdr/`.

Do not disguise `FAIL` as `DONE WITH NOTES`.

## 15. Change budget

The agent may:

- organize `src/herdr/` and its tests as the work needs, for example a
  `src/herdr/launch.ts` for the per-`cli` argv, within the module split of
  K1 to K6;
- extend the fake herdr and the Radiant fixture with agy routes, role
  access, a fake guard directory and the `--env` and guard-file
  observations;
- write Spec 0.21 and Plan 0.16 exactly as output 1 says, in unit 1;
- in the unit 2 fix round after its independent critique (revision 9),
  change the Spec 2.4 and 2.5 sentences and the `README.md` sentence that
  state the output 4 callback, the C1 reserved names and the G4 tab
  environment, so they match revision 9, without a new Spec revision
  number;
- in the unit 2 fix round after revision 10, change the Spec 2.5
  sentences that state the recorded agy data, the `onPreparation` patch
  and `checkGuard`, so they match revision 10, without a new Spec
  revision number.

The agent may not, without HOLD:

- change a read-only path or this contract;
- change the Spec or the Plan beyond output 1;
- change the stack or the CI;
- add features not asked for, such as launch settings or a guard for other
  CLIs, another agy mode, prompt auto-approval, a copy of the allowlist, or
  cleanup of launch files;
- mix the work of the two units in one PR.

## 16. Completion report

Written in each unit's verification report of output 11, with Status
(`DONE`, `HOLD` or `FAIL`), Changed, Verification evidence, Engineering
notes, Remaining limitations and Learn Back candidate, in the format of the
Radiant Task Contract template at the reference above. The contract's
`DONE` waits for unit 2's green CI, the smoke and both independent
critiques.

Known limitations, to record in the report:

- an agy unit does not run unattended: the owner's guard auto-approves only
  the read-only group, and only when the user turns it on, so
  sandbox-escape requests wait for a human in the tab;
- the owner's guard, unchanged, resolves the allowlist's relative paths
  against the `Cwd` the agent supplies (`agy-guard.py:648-655`): with
  auto-approve on, a sandbox-bypass call whose `Cwd` is outside the
  worktree, such as `ls -la` with `Cwd: "/etc"`, can match the allowlist and
  be approved without a human. Proposed follow-up issue on the Tecbot-side
  guard: pin `Cwd` inside the worktree before matching. Not a unit 1 or
  unit 2 item, since the guard is not Demerzel's;
- the owner's guard reads `TECBOT_AGY_AUTO_APPROVE` and
  `TECBOT_AGY_SETTINGS` from its environment before
  `.agents/tecbot-guard.json` (`agy-guard.py:148-154`), and
  `TECBOT_AGY_ALLOWLIST`, `TECBOT_AGY_INBOX` and `TECBOT_AGY_GUARD_LOG`
  elsewhere, so a value inherited from the herdr server's environment
  could override `auto_approve_allowlist: false`. Demerzel cannot unset a
  variable through herdr, so G4 sets them in the tab: the auto-approve
  switch to the recorded value, the other four empty, which the guard
  treats as unset. This assumes agy passes its environment to the hooks
  it runs, as the guard's own tests with these variables already do;
  probe Q4 checks it with `TECBOT_AGY_GUARD_LOG`. The before-launch steps
  K2 and K3 run in Demerzel's own process and read none of them;
- the self-tampering surface is smaller than in revision 3: no hook source
  lives in a trusted checkout, the settings file is outside the worktree,
  and `.agents/tecbot-guard.json` is inside `.agents`, which the owner's
  guard denies to the agent;
- two copies of the settings data exist until the follow-up below:
  Demerzel's K1 module and the owner's template, used by Tecbot's manual
  dispatches. The fixtures pin K1 to the template as captured; a later
  change to the template shows only when F1 is rerun, which the critique
  of each unit 1 change does. The guard's own files have one copy only;
- read-only roles depend on agy's plan mode; Radiant records that an
  unrecognized mode silently runs in `auto`, so a future agy that renames
  `plan` loses the restriction without an error, until the smoke shows it;
- the result of probe Q3b (revision 8, agy 1.5.27): a read-only agy unit
  needs two human approvals to finish, its plan and the write of its
  return, plus a folder trust prompt when its worktree is not in
  `trusted_workspaces`; agy persists that trust answer in its global
  settings;
- `route.ts` still ignores `vendor` independence; proposed follow-up issue,
  per Radiant's routing note;
- Demerzel adds `.agents/` to the main checkout's `info/exclude`, shared by
  every worktree of the project;
- the settings file and the guard files stay after `close`;
- the agy launch depends on `/tmp/tecbot-agy/shim/zsh`, which a reboot
  removes; until the owner recreates it (Plan prerequisite), agy commands
  fail inside the sandbox. A persistent shim path is possible only if
  Seatbelt can read it, which `~/.local/share/tecbot-agy/shim` cannot; no
  dotfiles change is proposed until such a path is found;
- herdr `--env` and `--kind agy` were checked on herdr 0.9.5 and agy
  1.5.23; the minimum herdr version stays 0.9.0, and an older server that
  refuses `--env` makes the agy launch fail with the herdr error, after the
  guard was installed;
- a new adapter whose `cli` the backend has no branch for is refused by
  name until Demerzel adds that branch.

Proposed follow-up, not in scope: `generate-session-settings.sh`,
`filter-agy-settings.sh` and `install-guard-hook.sh` become thin wrappers
over Demerzel's K2 and K3 (for example a `demerzel` command for a given
worktree), so one settings source serves both paths and the fixtures stop
being needed.

## 17. Completion rule

> **Do not declare DONE because the code looks right. Declare DONE only when
> the observable criteria, the applicable engineering and the verification
> evidence converge.**

## 18. Owner decisions

From the owner's own text in the issues and on the Tecbot cards
(America/Sao_Paulo). They are not reopened by the Build.

1. **2026-11-17:** "There is no hard-coded harness list. A harness added to
   the Radiant adapters shows up in Demerzel after a pin bump. Tests pass."
   (#60, approved 12:53). **Contract impact:** objective, H1 to H6, AC-agy-3,
   FAIL condition 7.
2. **2026-12-07, 18:22:** dispatching an agy-routed unit through Demerzel
   launches it in a herdr tab with the guard hook installed before the
   first command, and a backend test of that launch fails on `5318475` and
   passes on the PR (#76). **Contract impact:** G0 to G10, the red proofs of
   section 11, FAIL condition 3.
3. **2026-12-07, 18:37:** agy enters through the Radiant adapters in #60;
   #76 closes with it; done-check
   `DEMERZEL_RADIANT_ROOT=~/workspaces/github/faelplg/radiant bun run check`;
   known limits: sandbox-escape requests still need a human, and the live
   smoke uses agy with Gemini while its Claude quota is out, recording the
   model. **Contract impact:** section 11 smoke, section 16 limits;
   decision 9 puts both `Fixes` in the PR of unit 2.
4. **2026-12-07, 22:40, O1 (card t740s3519):** "Tecbot default, Rafael
   skipped O1; reversible on his word". The revision 2 recommendation, the
   user's configured before-tab commands, stood until decision 5.
5. **2026-12-07, 22:44, O1, superseding decision 4 (card t743u):** "Reescreve
   em typescript então. Seja esperto nessa." ("Then rewrite it in
   TypeScript. Be smart about it.") Demerzel does the agy session
   preparation in TypeScript instead of calling the owner's scripts.
   Decision 9 narrows it: the guard stays in Python. **Contract impact:**
   K1 to K6, F1 to F4, G1 to G3; outputs 12 and 13; the dropped T1 tokens
   of revision 2.
6. **2026-12-07, 22:40, O2 (card t740s3519):** "O2: libera a exceção do
   --settings do agy" ("O2: allow the agy --settings exception"). Approved
   exception to Spec 2.5 and 6, only for agy's `--settings` file.
   **Contract impact:** S2, G6, output 1 (Spec 2.5, 6 and the Spec 9
   sentence).
7. **2026-12-07, 22:40, O3 (card t740s3519):** "O3: --mode plan entra
   agora" ("O3: --mode plan goes in now"). Passing `--mode plan` for
   read-only roles (`access: read` in Radiant's `agents.json`, per
   Radiant's agy README) is in this scope, no longer a follow-up.
   **Contract impact:** objective, M1 to M4, `LaunchPlan.role`, AC-agy-4
   and its red proof and mutation, G6, probe Q3, smoke with a `read` role.
8. **2026-12-07, 22:40, O4 (card t740s3519):** "O4: harnessSupport com
   motivo" ("O4: harnessSupport with a reason"). `supportsHarness` becomes
   `harnessSupport` with a reason. **Contract impact:** H3, output 4, L1.
9. **2026-12-07, 23:12, the split (card t745s3545):** "Vai de TS em tudo
   menos o guard, que fica em Python, em 2 PRs" ("Go with TS for everything
   except the guard, which stays in Python, in 2 PRs"). `agy-guard.py`
   stays the hook agy runs, with `hooks.json` unchanged; Demerzel's
   TypeScript covers the settings data and generation, the agy-only
   filtering and the hook install; two PRs, unit 1 then unit 2 (section 4).
   Discarded: the TypeScript guard of revision 3 (a guard engine and a hook
   run by `bun`), for three reasons: its security surface (a new decision
   engine that had to be proven never looser than the Python one, a hook
   source in a checkout the agent's settings trust, and a new state file
   the agent could reach); the runtime of the hook path (a Nix or Homebrew
   `bun` started by agy under Seatbelt, unproven, against the system
   `/usr/bin/python3` that works today); and size (about 4,500 to 6,000
   changed lines against about 3,400 with docs). **Contract impact:**
   objective; status; section 4 units and sizes; K1 to K6; F1 to F4;
   non-goals 2 to 4; the probes; refinement 6.
10. **2026-12-07, 23:44, approval (card t746s3559):** "Aprovo a revisão 5 e
    pode começar o build do PR1" ("I approve revision 5, and the PR1 Build
    can start"). Revision 5 is approved and unit 1 is active; the
    activation is the first commit of the PR 1 branch. **Contract impact:**
    status, lifecycle and Build entry commit lines; `ACTIVE.md`.

11. **2026-12-09, revision 9 (this session):** "Pode, segue com a emenda
    e depois manda pro Codex" ("Go ahead with the amendment, then send it
    to Codex"), after the unit 2 independent critique of PR #97 (`agy`,
    `gemini-4-neon-high`, PASS-WITH-CHANGES) confirmed both Copilot
    threads, and "Manda o codex na 6.2" ("Send Codex on 6.2"): the unit 2
    fix round runs on Codex with `gpt-6.2-sol`. The two Copilot threads
    of the amendment PR #98 then made the copy deep and pinned `HOME` in
    the tab, since reserving it in `env` alone left the value inherited
    from the herdr server. **Contract impact:** output 4, C1, G1, G4, the
    section 11 focused verification of output 4, G4 and C1, and the
    section 15 change budget.

12. **2026-12-10, revision 10 (this session):** a Copilot thread on PR #97
    (`src/herdr/backend.ts:415`) found that `checkGuard` checked only the
    settings file's shape, so a valid but weaker file passed `resume`.
    Asked whether to amend and fix it before the merge or leave it to a
    follow-up issue, the owner chose "Amend and fix now". The settings
    file gets the same digest check as `hooks.json`, and the fix round
    runs on Codex with `gpt-6.2-sol`, as decision 11 set. **Contract
    impact:** G2, K4, P1, the section 11 focused verification, mutation
    and readback, the section 4 Spec path note and the section 15 change
    budget.

### Critique of revision 3

Second round by `agy` in `gemini-4-neon-high`, role `radiant-grill`, on the
revision 3 delta: PASS-WITH-CHANGES, two blockers, four majors, three
minors. In revision 4:

- applied: blocker 2, `LaunchPlan.role` wired from `task.request.role`
  (output 4, M2, M3, output 7); major 4, probe Q3 split into a normal
  worktree write and the return write under the same `--settings` file
  (section 11); minor 1, an empty or relative `home` refused (K2); minor 2,
  the K1 scan over string and regex literals only; minor 3, the guard flag
  file's content checked at launch and resume (K4, P1); and the reviewer's
  points on the AC-agy-4 red proof (an early red at `5318475` plus the mode
  mutation) and on the Frame (the Spec 9 sentence of output 1, no
  `FRAME.md` edit);
- recorded as a known limit and a Tecbot-side follow-up, not applied:
  major 2, `Cwd` not pinned to the worktree, because the guard is the
  owner's and stays unchanged (section 16);
- no longer applicable with decision 9: blocker 1 (a hook source in a
  trusted checkout, and a guard state the agent could edit), major 1 (fail
  closed when `bun` cannot start, and the 10 s limit), and major 3 (the
  limits of decision fixtures, `realpath` of missing paths, and the
  universal "never looser" claim); the guard's decisions are no longer
  ported.

### Critique of revision 4

Third round by `agy` in `gemini-4-neon-high`, role `radiant-grill`, on the
revision 4 delta: PASS-WITH-CHANGES, two blockers, two majors, four
minors. It confirmed that the allowlist and `hooks.json` cannot drift
(one user copy), that the AC-agy-4 red proof and the `LaunchPlan.role`
wiring are sound, that the Spec 9 sentence needs no `FRAME.md` edit, that
the unit 1 drift trailer is valid, and that no Radiant change, dependency
or ADR hides in the delta. All findings are applied in revision 5:

- B1, `hooksSha256` could not reach the record, which is written and
  `launching` before `backend.launch()` (`src/core/commands/dispatch.ts:141-151`):
  the optional `onPreparation` callback of output 4, persisted by the core
  before the backend's next step, called by G2 before `tab create`; P1
  fails an agy task without it; mutation, focused test and readback added.
  The `LaunchOutcome` patch is the discarded alternative, with the reason
  in output 4;
- B2, Q3a could print PASS on an agy error and had no control: Q3a now runs
  a control without `--mode` that must write its file, checks both exit
  codes and turns, and has PASS, FAIL and INVALID outcomes, INVALID never
  counting as PASS (section 11);
- M1: no capture date in `source.json`; the date goes in the report (F1,
  section 11);
- M2: `writeAgySettings` creates the parent directory, with a test and a
  mutation (K2);
- minors: `realpathSync` and both spellings of temporary paths normalized,
  with a scan for leaks (F1); Q4 checks the shim, uses a private guard log
  that starts absent, and matches a token unique to the run beside the
  deny; the guard's `TECBOT_AGY_` variables are pinned in the tab (G4, K1,
  C1), with the limit and its assumption in section 16; `#77` replaces the
  placeholder; the Spec 2.1 harness comment joins output 1;
- the PR 2 size risk is restated, with what leaves the count first
  (section 4).

### Contract-level refinements

Not owner decisions; they take effect when the owner approves this
contract, and output 1 copies them into Spec section 9 with their discarded
alternatives.

1. **Facts reach the backend through a factory in `prepareDispatch`**, after
   the pin gate and the catalog read of the same checkout, with the role
   access beside them. Discarded: putting `cli`, `efforts` or `access` in
   the core `Task`, which would make the core carry Radiant facts; letting
   `src/herdr/` read `adapters/` or `agents.json`, which breaks the
   boundary of TC-0002 EB-05; a mutable setter on the backend.
2. **Resume decides from the recorded preparation**, so it never needs
   Radiant and a pin bump never changes how an existing task is checked.
   Discarded: reading the facts on every command, which would make
   `status` and `close` fail with a broken Radiant checkout.
3. **The agy guard check is a file check** at launch and resume, not a
   reading of the hook's behavior, which is the user's.
4. **The settings file lives in the task's `logs/<id>/`**, beside
   `prepare.log`, outside the worktree, so the agent cannot edit its own
   settings. Discarded: inside the worktree; a parallel state tree.
5. **The `herdr.launch` block accepts only `agy`, and needs `guard_dir`.**
   The guard is the user's file, so agy is not supported until the user
   names it. Discarded: a generic block for every `cli`, with no user; a
   default guard path in the source, which would name the owner's home.
6. **The guard's files have one copy, the user's; Demerzel copies
   `hooks.json` at install and holds no allowlist** (Tecbot's question on
   the shared source). The guard reads only its own directory and the flag
   file Demerzel writes in the format the guard already reads, so nothing
   in Demerzel can drift from what the guard reads. Discarded: Demerzel
   owning the allowlist and `hooks.json` and emitting them into the guard's
   directory, which writes into the owner's files and makes Tecbot's
   manual dispatches depend on Demerzel; parity tests pinning a Demerzel
   copy of the allowlist, which keeps a second copy that nothing in
   Demerzel reads and the check could only compare against an old capture.
7. **Golden fixtures instead of calling the scripts in tests.** The CI has
   no `~/.local/share`, so the check compares against committed output of
   one capture run; the verifier's rerun of the capture catches drift.
   Discarded: running the owner's scripts from `bun run check`; writing
   expected values by hand, which would test the port against itself.
8. **The filter becomes a property, not a step.** Demerzel writes the
   agy-only file directly from K1, which holds no `tecbot` key, and K2
   refuses one; F2 still proves the result equals the owner's
   generator followed by the owner's filter. Discarded: writing a session
   file and filtering it, two files and a step with nothing to remove.
9. **Auto-approve comes only from `auto_approve_allowlist`, default off.**
   Discarded: reading the template's `tecbotAutoApproveAllowlist`, which
   would make Demerzel read a Tecbot key and the owner's template.
10. **An unknown role starts in plan mode.** Only a direct core caller can
    have one; the stricter mode is the safe default. Discarded: refusing the
    launch, which would break the smoke and direct callers for no safety
    gain; `write`, which would fail open.
11. **Unit 1 carries the `Architecture-Drift: skip` trailer.** Its module is
    not called by any command yet, so the model changes in unit 2, with
    the launch. Discarded: modelling an uncalled module in unit 1.
12. **Launch-time data reaches the record through `onPreparation`**, the
    same pattern as `onCreated`, so it is on disk before the next effect.
    Discarded: a patch on `LaunchOutcome`, which arrives after the tab and
    the agent (output 4).
13. **The guard's environment overrides are pinned in the tab.** Demerzel
    sets `TECBOT_AGY_AUTO_APPROVE` from the recorded value and blanks the
    other four, which the guard treats as unset, because herdr cannot unset
    a variable. Discarded: documenting the inheritance as a limit only,
    which lets a stray server variable turn auto-approve on against the
    user's configuration; reading the variables in Demerzel's own process,
    which is not the hook's.
