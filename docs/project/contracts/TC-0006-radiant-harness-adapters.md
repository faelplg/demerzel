# Radiant Task Contract - Demerzel - Harness types from the Radiant adapters, and agy

**Contract ID:** `TC-0006`\
**Template version:** `0.4`\
**Contract revision:** 3, 2026-12-07. Revision 1 received the cross-vendor
critique of `agy` in `gemini-4-neon-high`, role `radiant-grill`: verdict
PASS-WITH-CHANGES, with one blocker, two majors, two minors and one nit,
all applied in revision 2 before any Build: the constructor order and the
red-proof test limits (H3, section 11), the `/tmp` shim (sections 3, 11 and
16, output 1), the single-harness agy smoke (output 8), the empty `PATH`
(G4), the broadened H5 scan, `cli` recorded for every launch (G0, P1), three
more test updates (output 7), both views (A1), `lstat` checks (G3) and the
route reason without a doubled prefix (H3). Revision 2 also applied Tecbot
finding T1: agy 1.5.23 refuses a `--settings` file holding a key it does
not know. Revision 3 records the owner decisions O1 to O4 of 2026-12-07,
22:40 and 22:44 (section 18, decisions 4 to 8). O1 replaces the configured
before-tab commands with a TypeScript port of the agy session preparation
and guard, checked against golden fixtures of the owner's scripts (K1 to
K7, F1 to F5). O3 brings `--mode plan` for read-only roles into scope (M1
to M4, AC-agy-4). The size grows past the single-PR threshold, so section 4
proposes a split into two PRs for the owner's choice. The T1 design of
revision 2, with its tokens and configured commands, is dropped: Demerzel
now writes the agy settings file from its own policy and never writes a
key agy refuses. The critic of revision 1 recommended approving O1 to O4 as
written in revision 2\
**Project:** `demerzel`\
**Iteration:** Plan 0.16, increment 15 (written by output 1)\
**Status:** `HOLD`, waiting only for the owner's choice of the split in
section 4, "Execution units" (section 18, "Open for the owner"). The owner
decisions O1 to O4 are recorded\
**Lifecycle:** proposed on 2026-12-07 on branch
`feat/60-radiant-harness-adapters`; the cross-vendor critique of revision 1
is applied; the orchestrator activates it in `ACTIVE.md` after the owner
chooses the split and approves the revision that writes it, as for TC-0003
and TC-0005\
**Owner:** Fael (human); contract authored by an agent (`claude-code`,
model `claude-opus-5-5`); Build by an agent in the `radiant-dev` role,
expected on Codex; orchestrator responsible for the probes, the smoke and
the independent critiques\
**Risk tier:** `2`. Every `dispatch` changes how it decides what to launch,
for every harness. The herdr backend gains a launch that writes agy
permission settings and installs the guard hook that decides, on every agy
tool call, whether to deny, ask a human or auto-approve. A guard looser
than the owner's current one, or a wrong order, would let an agy agent run
a command the owner's guard denies today. No secret, no new dependency and
no new egress of Demerzel's own; test effects stay in temporary
repositories, with the fake backend or the fake herdr, and the herdr
scenario on its own isolated server\
**Capability:** `default`\
**Engineering Baseline:** `Radiant Engineering Baseline v0.1`\
**Engineering Profile:** `docs/project/ENGINEERING-PROFILE.md`\
**Radiant reference:** `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d`, the pin
of `.radiant.json`; this contract needs no change in Radiant and no pin bump\
**Build entry commit:** the `main` commit where `ACTIVE.md` starts pointing
to this contract, recorded in the report before the first edit. The red
proofs of AC-agy-2 and AC-agy-4 are taken against `5318475`, named by the
issue

## 1. Objective

> **The herdr backend holds no harness list. The herdr agent kind and the
> accepted effort levels of every harness come from the pinned Radiant
> adapters (`provides.json`: `cli` and `efforts`), so a harness added to the
> adapters with a `cli` the backend can launch is dispatched after a pin
> bump with no Demerzel change. A unit routed to `agy`, `agy-claude` or
> `agy-orchestrator` is launched in a herdr tab of the project workspace.
> Before the tab opens, so before the agent's first command, Demerzel writes
> the unit's agy settings and installs the agy guard hook in its worktree,
> both in TypeScript from one policy module that matches the owner's
> current scripts on golden fixtures. A unit whose Radiant role has
> `access: read` starts agy with `--mode plan`.**

## 2. Why this task exists

**Source plan/spec:**

- [faelplg/demerzel#60](https://github.com/faelplg/demerzel/issues/60):
  no hard-coded harness list; a harness added to the Radiant adapters shows
  up after a pin bump. Scope extension by the owner, 2026-12-07 18:37: agy
  enters through the adapters in this issue, with AC-agy-1 to AC-agy-3.
- [faelplg/demerzel#76](https://github.com/faelplg/demerzel/issues/76):
  launch agy-routed units through the herdr backend; closed by the PR that
  completes the dispatch path. It blocks
  [faelplg/demerzel#61](https://github.com/faelplg/demerzel/issues/61),
  which makes Demerzel the dispatch path.
- Owner decisions of 2026-12-07, 22:40 and 22:44 (section 18): O1, the agy
  session preparation in TypeScript; O2, the agy `--settings` exception;
  O3, `--mode plan` now; O4, `harnessSupport` with a reason.
- Radiant at the pin: `docs/routing.md`, "Adapter facts" (`cli` is "also
  the herdr launch kind"; `efforts: []` "means no effort control") and "Note
  for Demerzel" (replace `KIND` and `EFFORT` with `cli` and `efforts`; key
  launch branches on `cli`; "read-only roles need `--mode plan`"; refuse a
  discovered harness without launch support by name);
  `adapters/agy/README.md`, "Launch facts for the operator".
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
- The hand launch of agy works only with five steps done in order (session
  settings, guard hook, settings filter, shim and locale, then the agent).
  Done by hand, any of them can be skipped. In Demerzel the order becomes
  code, tested against the fake herdr.
- The guard policy lives today in four shell and Python files outside any
  repository with CI. Ported into one Demerzel module and pinned by golden
  fixtures of those files, every change to it is reviewed and tested.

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
    0"; "launch flags belong to the operator/backend, not adapter facts".
- agy 1.5.23 on this Mac (`agy --help`, read only): `--mode` "Set the agent
  execution mode for this session (accept-edits, auto, plan)"; `--settings`
  "Settings for this session only, never saved: a JSON object of
  settings.json keys, inline or as a file path".
- Demerzel at `5318475`:
  - `src/herdr/backend.ts`: `KIND` and `EFFORT` (lines 16-20);
    `supportsHarness` (103-105); `prepare` (225-235) builds Claude Code
    hook data keyed on the harness name `claude-code`; `modelArgs` (237-245)
    and `launch` (285-368) branch on `plan.harness === "codex"`;
    `verifyLaunch` (374-379) runs the postcondition only for
    `check.harness === "claude-code"`. The constructor is
    `(env, config, options: HerdrOptions = {})`, whose keys are
    `startTimeoutMs`, `paneReadyWaitMs`, `promptTimeoutMs` and
    `postconditionWaitMs`. `src/herdr/backend.ts` already imports `git`
    from `src/core/git.ts`.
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
- The owner's agy tooling in `~/.local/share/tecbot-agy/` (read, not run,
  not modified; the Build's capture script of F1 is the only thing that
  runs it):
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
  2. `hooks/install-guard-hook.sh <worktree> [settings]` (44 lines): refuses
     when `.agents` is tracked or a different `.agents/hooks.json` exists;
     copies `hooks/hooks.json` (a `PreToolUse` hook, matcher `*`, command
     `/usr/bin/python3 ~/.local/share/tecbot-agy/hooks/agy-guard.py`,
     timeout 10) into `<worktree>/.agents/`; appends `.agents/` to
     `<git common dir>/info/exclude`; writes `.agents/tecbot-guard.json`
     with `autoApproveAllowlist` from the settings; fails when `.agents`
     still shows in `git status`. `hooks/README.md`: agy 1.5.23 loads hooks
     only from the workspace `.agents/hooks.json` or global config;
     `--settings` cannot carry them.
  3. `filter-agy-settings.sh <session-settings.json> <agy-settings.json>`
     (48 lines, added by the owner on 2026-12-07 for T1): drops every
     top-level key that starts with `tecbot`, case-insensitive, keeps the
     rest in order, refuses the same path or a non-object, writes
     atomically. Tecbot checked on 2026-12-07 that agy 1.5.23 refuses the
     unfiltered file and accepts the filtered one. It stays the owner's
     command for Tecbot's manual dispatches; Demerzel's settings writer
     never produces such a key (K2).
  4. `hooks/agy-guard.py` (724 lines, `/usr/bin/python3`): reads the hook
     payload on stdin and prints `{"decision": ...}` or nothing. In order:
     a payload that does not parse is `force_ask`; for `run_command`, a
     hard deny of `sudo` (any path) or `rm` with both `r` and `f` flags
     (`-rf`, `-fr`, `-r -f`, `-Rf`, `--recursive --force`); a deny when the
     command, its `Cwd` or any path-like argument (key matching
     `path|file|uri|dir|target|cwd|abs`) touches `.env*`, `.ssh` or
     `.agents`; for `BypassSandbox: true`, `allow` once only when
     auto-approve is on and every `&&` segment matches a rule of
     `hooks/auto-approve-allowlist.txt` (a pattern language with flag sets,
     optional and repeated atoms and the placeholders `relpath`, `pathspec`,
     `rev`, `n`, `name`, `json-fields`, `repo` and `inbox-check`), else
     `force_ask`; otherwise no output. Any other shell metacharacter,
     newline, backslash or unquoted glob makes the allowlist miss. Each call
     appends one JSON line to `hooks/agy-guard.log`. Auto-approve comes from
     `TECBOT_AGY_AUTO_APPROVE`, else the first `.agents/tecbot-guard.json`
     found walking up eight levels from the payload's `Cwd`.
  5. `hooks/auto-approve-allowlist.txt` (56 lines, 16 rules: an inbox
     done-check, git `status`, `diff`, `log`, `show`, `rev-parse`, `branch`,
     gh `issue list`, `issue view`, `pr list`, `pr view`, `pr checks`, `ls`,
     `cat`, `head`); `tests/test_agy_guard.py` (27 tests),
     `tests/test_filter_agy_settings.py` (9 tests), `tests/mutation_check.py`
     (neutralizes five guard functions and requires a failing test).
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

Not yet known, and settled by the probes of section 11 before the Build:
whether agy 1.5.23 runs a workspace hook whose command is the `bun`
executable and a TypeScript file (Q1); what agy does when the hook command
cannot start or exits without output (Q2); and whether a session started
with `--mode plan` can write the gitignored return file
`.radiant/reports/<id>.md`, with or without a human approval (Q3).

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

`src/herdr/agy/` and `test/herdr/fixtures/agy/` are new directories under
these paths.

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
  by the Build on the owner's Mac with `TECBOT_AGY_DIR` passed in, against a
  scratch repository in a temporary folder, writing nothing under that
  directory (F1 checks it). No test of `bun run check` runs it.
- No `claude`, `codex` or `agy`: the probes and the smoke with real agy are
  the orchestrator's, with the owner present.

### Network

`ALLOWED FOR` only `npx --yes likec4@1.61.1` fetching that exact package
when it is not already in the npm cache, for the architecture tools of
output 10. `DENIED` for anything else.

### Execution units

The change no longer fits one PR (sizes below, changed lines added plus
removed, estimated from the files of section 3). The owner chooses before
activation (section 18, "Open for the owner").

| Part | Source | Tests | Fixtures (generated) | Docs | Total |
| --- | --- | --- | --- | --- | --- |
| TS port of the agy prep and guard (K, F, part of G and S) | ~850 | ~650 (with the ~150-line capture script) | ~700 | ~450 (Spec 0.21, Plan 0.16, architecture, verification) | ~2,650 |
| Adapter facts, agy dispatch, `--mode plan`, #60 list removal (H, E, C, G, M, P, B, Z, L) | ~500 | ~950 (agy, H5, H6, config, resume, fakes, smoke, scenario) | 0 | ~400 (README, architecture, verification) | ~1,850 |
| One PR | ~1,350 | ~1,600 | ~700 | ~850 | ~4,500 |

Recommended split, two execution units of this contract, each its own PR
and Build, the second built on the merged first:

- **Unit TC-0006.1, PR 1: the agy session preparation and guard in
  TypeScript, with parity.** Outputs 1 (Spec 0.21 and Plan 0.16 for the
  whole contract, in its first commit), 12, 13 and 14, and output 10 for the
  new guard container; requirements K1 to K7, F1 to F5, the install steps of
  G2 and G3 as a module with its own tests, S1, S2 and S4, and B3. The module
  is not yet called by `launch`. About 1,950 hand-written lines and 700
  generated fixture lines. Its PR carries `Refs #60` and `Refs #76`, and
  `Closes #<n>` of a new issue the orchestrator opens before activation,
  "Port the agy session preparation and guard to TypeScript", added to the
  project `lab.fael.tech`.
- **Unit TC-0006.2, PR 2: harness facts from the adapters, agy dispatch and
  `--mode plan`.** Outputs 2 to 9 and 11, output 10 for the rest of A1 to
  A3; requirements H1 to H6, E1 to E3, C1 to C4, G0 to G10, M1 to M4, P1 to
  P3, S3, B1, B2, Z1 to Z3 and L1; AC-agy-1 to AC-agy-4. About 1,850 lines.
  Its PR carries `Closes #60` and `Closes #76`.

Each unit has its own Build entry commit, verification report, red proof
where it has one (AC-agy-2 and AC-agy-4 belong to unit 2), CI and
independent critique. Unit 1 alone leaves `bun run check` green, since its
module and tests stand alone. On the owner's choice, the next revision
writes the units into this section and splits sections 11 and 12 per unit;
no `radiant-units` block is added, since the units are dispatched by hand
until #61.

Discarded: one PR of about 4,500 lines, beyond the review size the owner
set and not buildable with its critique and CI by 2026-12-11; a third PR
for #60 alone, which cannot close #60 because AC-agy-1 to AC-agy-3 are part
of #60.

Schedule, for the split: probes Q1 to Q3 and the unit 1 Build on
2026-12-08; unit 1 critique, fixes, CI and merge on 2026-12-09; unit 2
Build on 2026-12-09 and 2026-12-10; its critique, CI and smoke by
2026-12-11. It fits only with no `HOLD` on the way; any probe that fails
moves it past 2026-12-11 (section 13).

## 5. Required outputs

1. Spec 0.21 and Plan 0.16, in the first commit of unit 1 and before any
   code, in English:
   - Spec header: revision 0.21, the Build date, one sentence saying harness
     launch facts come from the pinned Radiant adapters and agy-routed units
     launch with Demerzel's own agy settings and guard, for
     faelplg/demerzel#60 and #76.
   - Spec 2.4: the `herdr.launch` block in the example and its rules
     (requirements C1 to C4).
   - Spec 2.5: the launch table becomes per `cli` (claude, codex, agy), with
     the agy row of requirement G6 and the mode of M3; the sentence "Tabela
     de lançamento, só para os dois harnesses com adapter Radiant" and the
     effort paragraph are replaced by requirements H1 to H4 and E1 to E3; a
     bullet states the agy launch order (G0 to G9); the postcondition
     bullets state the per-`cli` rule of P1 to P3; the sentence "O backend
     nunca passa flags de permissão ou de bypass" gains the agy exception of
     decision O2, worded as S2.
   - Spec 2.5, a new subsection "agy guard": the policy of K1, the decision
     order of K3, the hook contract of K4 and K5, and the parity rule of F3
     to F5.
   - Spec 3, item 6: candidate support comes from the backend built with
     the rule's adapter facts (H2, H3), with its English reason; the
     catalog also reads each role's `access` (M1).
   - Spec 6: bullets for requirements S1 to S4.
   - Spec 7: a new item 13, "Harness facts from the Radiant adapters and the
     agy launch (faelplg/demerzel#60, #76)", listing the proofs of section
     11.
   - Spec 9: a "Revision 0.21" table with the owner decisions of section 18
     and the refinements approved with this contract, each with its
     discarded alternative.
   - Plan 0.16: header line, "Revision 0.16 gives increment 15 its Spec
     change and its Task Contract", increment 15 at the top of "Próximos"
     in its two units, linking this contract, #60, #76 and the unit 1
     issue, and two prerequisite rows, owner, before unit 2: "the Demerzel
     `config.json` with `herdr.launch.agy` (C3), through the dotfiles" and
     "`/tmp/tecbot-agy/shim/zsh -> /bin/zsh`, recreated after every reboot
     with `mkdir -p /tmp/tecbot-agy/shim && ln -sfn /bin/zsh /tmp/tecbot-agy/shim/zsh`".
     A third row, orchestrator with the owner, before unit 1: "probes Q1 to
     Q3 of TC-0006 section 11, recorded in the unit 1 report". Closing the
     increment in "Feito" is the orchestrator's, after `DONE`.
2. The adapter launch facts and role access in the Radiant integration (H1,
   H2, H6, M1, M2): `readCatalog` also reads `cli` and `efforts` of each
   candidate adapter and `access` of each agent; `prepareDispatch` builds
   the backend from those facts through a factory the CLI passes in, and
   returns that backend with the task.
3. The table-driven herdr backend and the agy launch (H3 to H5, E1 to E3,
   G0 to G10, M3, M4, P1 to P3): no harness name and no effort level in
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
   whether `<cwd>/.agents/hooks.json`, the settings file and the guard state
   file exist as regular files at that moment. `FAKE_HERDR_LOG` keeps its
   format.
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
   the guard (what it denies, asks and may auto-approve, and where its log
   is).
10. The architecture model updated in the same PR as the code it describes
    (section 7, "Architecture model").
11. `docs/project/verification/<date>-tc-0006-radiant-harness-adapters.md`
    (one per unit when split) with the entry commit, the Completion report,
    the evidence of section 11, the red proofs of AC-agy-2 and AC-agy-4,
    and the traceability table. The orchestrator adds the probes, the
    smoke, the critiques and the CI links.
12. The agy policy, settings writer, guard installer, guard engine and hook
    entry in `src/herdr/agy/` (K1 to K7).
13. The capture script, the payload list and the golden fixtures in
    `test/herdr/fixtures/agy/` (F1, F2), committed.
14. The parity, deny-rule and fail-closed tests (F3 to F5).

Do not create additional artifacts without observed need.

## 6. Non-goals

This task **must not**:

- change Radiant, its adapters or the pin; a missing adapter fact is `HOLD`;
- change, move or call at runtime the owner's scripts in
  `~/.local/share/tecbot-agy/`, or name any of their paths, file names or
  keys (`tecbot-guard.json`, `tecbotAutoApproveAllowlist`,
  `~/.local/share/...`) in `src/`; only the capture script of F1 under
  `test/` runs them, once, and takes their directory as an argument;
- turn the owner's scripts into wrappers over Demerzel (follow-up, section
  16);
- pass any agy mode other than `plan`, or a mode for `claude` or `codex`;
- auto-approve, answer or bypass any agy prompt beyond what the ported
  allowlist already allows when the user enables it, including
  sandbox-escape requests; an agy unit opens under Demerzel but does not run
  unattended (known limit of #60);
- add launch settings or a guard for `claude` or `codex`, or change their
  argv, cwd, postcondition or the Codex update override;
- replace `route.ts` by Radiant's reference resolver, or enforce `vendor`
  independence (Radiant routing note: "a decision for #60, not part of this
  change"; left as is, recorded in section 16);
- clean up the agy settings file, guard state or guard log on `close`;
- translate untouched Portuguese messages (#41);
- launch a real harness, or use session `lab`;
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
  `codex`, `agy`). Otherwise the reason, in English, is exactly one of:
  `no adapter launch facts for <h>`;
  `<h> uses cli <cli>, which the herdr backend cannot launch`.
  Inherited names (`constructor`, `__proto__`, `toString`) are never
  supported. Each reason already starts with the harness name, so
  `route.ts` pushes it as is, never `<h>: <reason>`.
- [ ] H4. Commands other than `dispatch` build the backend with empty maps.
  Nothing they call reads the facts (P1), so `status`, `wait`, `collect`,
  `close` and `resume` never need Radiant, and a moved or broken Radiant
  checkout never stops them.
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

Role access and mode (outputs 2 and 3; Spec 2.5 and 3), decision O3:

- [ ] M1. `readCatalog` reads `access` of every agent of `agents.json`,
  `read` or `write`; any other value or a missing key is
  `validator-failed`, as the other catalog files.
- [ ] M2. `prepareDispatch` passes the role-to-access map in the facts
  object of H2; the core `Task` gains no field.
- [ ] M3. For `cli: "agy"`, `prepare` records, before the first effect,
  `access`, the access of `task.request.role` in the map or `null` when the
  role is absent, and `mode`: `"plan"` when `access` is `read` or `null`,
  otherwise `null`. An absent role, possible only for a direct core caller,
  starts in plan mode, the stricter choice.
- [ ] M4. `mode: "plan"` puts exactly `--mode plan` on the agy argv of G6;
  `mode: null` puts no `--mode`. No other mode value exists in the code.
  `claude` and `codex` never get a mode, whatever the role (G10).

Configuration (output 5; Spec 2.4):

- [ ] C1. `herdr.launch` is optional. When present it is an object whose
  only allowed key is `agy`; any other key is `config-invalid` naming it.
  `herdr.launch.agy` is an object whose keys are all optional:
  - `trusted_workspaces`: an array of unique absolute paths without control
    characters, added to the settings' `trustedWorkspaces` before the
    worktree (K2);
  - `auto_approve_allowlist`: a boolean, default `false`; it turns on the
    allowlist of K3 for that user's agy units;
  - `done_check_dir`: an absolute path without control characters; when
    set, the allowlist placeholder `<done-check>` accepts an absolute path
    whose real path is inside it and whose file name matches
    `check-<n>-<slug>.py`; when absent, that rule never matches;
  - `path_prepend`: an array of absolute directory paths without `:` or
    control characters;
  - `env`: an object from names matching `^[A-Z_][A-Z0-9_]*$`, other than
    `PATH`, to strings without control characters.
  Unknown keys refuse. Validation reads no path on disk. Without the block,
  agy units launch with the defaults (only the worktree trusted,
  auto-approve off, no done-check rule, no prepend, no env).
- [ ] C2. Every violation is `config-invalid`, exit `2`, for every command,
  before any effect, with an English message naming `herdr.launch`, the
  offending key or index (keys quoted with `JSON.stringify`) and the rule,
  never an `env` value; `next` is the existing English
  "Fix the herdr block of the Demerzel configuration and run again."
- [ ] C3. The owner's setup is expressible without code:

  ```json
  "launch": { "agy": {
    "trusted_workspaces": ["<absolute path>", "<absolute path>"],
    "auto_approve_allowlist": true,
    "done_check_dir": "<absolute path of the done-check inbox>",
    "path_prepend": ["/tmp/tecbot-agy/shim"],
    "env": { "LC_ALL": "C" }
  } }
  ```

  The owner's absolute paths live in the user's `config.json`, generated by
  the dotfiles; Demerzel source and tests never contain the owner's home.
- [ ] C4. `herdr.session` and `herdr.workspace_labels` keep their rules.

agy policy and guard (outputs 12 to 14; Spec 2.5 "agy guard"), decision O1:

- [ ] K1. One module, `src/herdr/agy/policy.ts`, holds the whole policy as
  typed data: the agy settings (`agentMode`, `allowNonWorkspaceAccess`,
  `permissions.allow`, `ask` and `deny`, with the `.ssh` deny written as
  `write_file(<HOME>/.ssh)` and filled from the backend environment's
  `HOME` at `prepare`); the hard-deny rules (`sudo` by base name, `rm` with
  both `r` and `f`); the sensitive-path rules (`dotenv`, `ssh`,
  `hook-config`) and the path-like argument key pattern; the shell
  metacharacter classes; and the read-only allowlist as its pattern lines
  with reasons, the inbox rule's placeholder renamed `<done-check>`. The
  settings writer, the installer and the guard engine import it; no other
  file holds a policy literal. A test fails when a policy literal
  (`command(`, `write_file(`, `rm -rf`, `sudo`, `.ssh`, `.env`) appears in
  another file of `src/`.
- [ ] K2. The settings writer builds the agy settings from K1 and the
  configuration: `trustedWorkspaces` is `trusted_workspaces` in order, then
  the worktree's real path when absent. The type `AgySettings` has only
  agy keys; the file has no top-level key that starts with `tecbot`,
  case-insensitive, and holds the same keys, values and order as the
  owner's generator followed by the owner's filter (F3). It is written as
  JSON with indent 2 and a final newline, through a temporary file in the
  same directory and a rename.
- [ ] K3. The guard engine, `src/herdr/agy/guard.ts`, is a pure function
  `decide(payload, state)` returning the decision (`deny`, `force_ask`,
  `allow` or none), its reason and the log entry, in the order of
  `agy-guard.py`: a payload whose `toolCall` cannot be read is
  `force_ask`; for `run_command`, the hard denies; then the sensitive-path
  denies over the command and `Cwd`, or over the path-like arguments of any
  other tool; then, for `BypassSandbox: true`, `allow` once only when
  `state.autoApprove` is on, the tool is `run_command` and every `&&`
  segment matches an allowlist rule, else `force_ask`; otherwise none. Its
  tokenizer, chain splitter, metacharacter rejection, pattern language and
  placeholders behave as `agy-guard.py` does at the captured version, on
  every payload of F2.
- [ ] K4. The hook entry, `src/herdr/agy/hook.ts`, is what agy runs. It
  reads the payload from stdin and the guard state from the path given as
  its only argument, calls `decide`, prints `{"decision": ..., "reason":
  ...}` or nothing, and appends one JSON line to the state's log path. It
  fails closed: a payload that does not parse, a state file that is
  missing, unreadable or out of shape, or any thrown error prints
  `force_ask` with a reason naming the failure. A log write that fails
  never changes the decision. It opens no network connection and starts no
  process, and it imports only `node:fs`, `node:path` and the two modules
  above.
- [ ] K5. The guard state file, `<logDir>/agy-guard.json`, outside the
  worktree, holds the worktree's real path, `autoApprove`, `doneCheckDir`
  (or `null`) and the log path `<logDir>/agy-guard.log`. It replaces the
  owner's `.agents/tecbot-guard.json` and its eight-level walk up from the
  payload's `Cwd`.
- [ ] K6. `<worktree>/.agents/hooks.json` is one `PreToolUse` group with
  matcher `*` and one command hook, `timeout: 10`, whose command is the
  absolute path of the `bun` executable running Demerzel
  (`process.execPath`), the absolute path of `hook.ts` and the state file
  path, each single-quoted; a path holding `'` or a control character
  refuses the launch. The group key names Demerzel, not Tecbot.
- [ ] K7. Rule order is part of the policy: hard denies before the
  sensitive-path denies, both before any allowlist look-up, so no
  configuration turns a deny into `allow` or `force_ask`.

agy launch (output 3; Spec 2.5), for any harness whose `cli` is `agy`:

- [ ] G0. For every supported harness, `prepare` records the adapter's
  `cli` in `preparation` (`cli: "claude"`, `"codex"` or `"agy"`), beside the
  data it records today, so P1 can key on it for every new task.
- [ ] G1. For `cli: "agy"`, `prepare` also records, before the first
  effect: `settingsFile`, `<logDir>/agy-settings.json`; `guardState`,
  `<logDir>/agy-guard.json`; `guardLog`, `<logDir>/agy-guard.log`;
  `hookCommand`, the exact command of K6; `access` and `mode` of M3; and
  `tabEnv`, the exact `KEY=VALUE` pairs of G4. They are never re-read from
  the configuration for that task. Every path is per task, so two agy units
  never share a file.
- [ ] G2. `launch` prepares the worktree before any herdr call, in this
  order: refuse when `git ls-files` lists anything under `.agents` or when
  `<worktree>/.agents/hooks.json` exists with content other than K6's;
  write the settings file (K2) and the guard state (K5); create
  `<worktree>/.agents` and write `hooks.json` (K6); append `.agents/` to
  `<git common dir>/info/exclude` unless a line already equals it; check
  that `git status --porcelain -- .agents` is empty. Git runs through
  `src/core/git.ts`; no new process site is added (B3).
- [ ] G3. Then `launch` checks, each by `lstat` so a symlink fails:
  `<worktree>/.agents` is a real directory; `hooks.json`, the settings
  file and the guard state are regular files; `hooks.json` holds exactly
  K6's content and the settings file a JSON object. This is what "guard
  installed" means to Demerzel.
- [ ] G4. Only then `herdr tab create --workspace <recorded> --cwd <worktree> --label <label> --no-focus`
  runs, with one `--env NAME=VALUE` per configured `env` pair, in name
  order (`LC_ALL=C` in the owner's setup), and, when `path_prepend` is set,
  `--env PATH=<path_prepend joined by ":">:<the backend environment PATH>`;
  when `PATH` is unset or empty, only the prepend, with no trailing `:`
  (an empty entry would mean the current directory). The tab's cwd is the
  worktree.
- [ ] G5. The `tab create` answer follows the all-or-nothing confirmation of
  Spec 2.5 unchanged; `created` lists `tab`, `pane`, then `agent`.
- [ ] G6. `herdr agent start <name> --kind agy --pane <pane> --timeout <ms> -- --settings <settingsFile> [--mode plan] --model <model id>`,
  with `--mode plan` exactly when M3 recorded `mode: "plan"`, no effort
  flag, no `--worktree` and no other flag.
- [ ] G7. A refusal or failed step of G2, or a failed G3 check, ends the
  task in `launch-failed`, exit `1`, with `created` exactly `worktree`,
  `backend_error` naming the step and the file, and no herdr effect call:
  no `tab create` and no `agent start` in the fake herdr log.
- [ ] G8. The order is proven: at `tab create`, the fake herdr saw
  `.agents/hooks.json`, the settings file and the guard state present as
  regular files, and its log has `tab create` before `agent start`.
- [ ] G9. `send`, the snapshot, observation, recovery and `close` treat an
  agy unit like any other; `close --discard-worktree` removes a worktree
  holding the excluded `.agents/` without `--force`.
- [ ] G10. A `claude` or `codex` launch writes no agy file, passes no
  `--env` and no mode, and is byte-for-byte the argv of Spec 2.5 at
  revision 0.20.

Postcondition and resume (outputs 3 and 4; Spec 2.5):

- [ ] P1. `verifyLaunch` decides from `check.preparation`, never from the
  harness name or the facts, using the `cli` that G0 records for every new
  task: `cli: "claude"` runs the Claude Code postcondition; `cli: "agy"`
  repeats G3, read only, and checks that the `bun` executable and
  `hook.ts` named in the recorded `hookCommand` still exist, so a request
  sent later by `resume` still meets the guard; any other `cli` passes with
  no call.
- [ ] P2. A task recorded before revision 0.21 has no `cli` in its
  preparation: it gets the Claude Code postcondition exactly when its
  preparation has a string `worktreeName`, and otherwise passes with no
  call, so legacy Claude Code and Codex tasks keep their behavior.
- [ ] P3. An agy task whose guard files are gone or changed at `resume`
  goes to `launch-failed` with the reason naming the file, and the request
  is not sent, as a Claude Code mismatch does today.

Parity with the owner's scripts (outputs 13 and 14):

- [ ] F1. `test/herdr/fixtures/agy/capture.ts`, a Bun script outside
  `bun run check`, run once by the Build on the owner's Mac:
  `bun test/herdr/fixtures/agy/capture.ts <TECBOT_AGY_DIR>`. It creates a
  scratch repository and worktree in a temporary folder with the fixed tree
  the payloads need (for example a symlink that leaves the worktree), runs
  `generate-session-settings.sh`, `install-guard-hook.sh` and
  `filter-agy-settings.sh` there with explicit output paths, and runs
  `/usr/bin/python3 <dir>/hooks/agy-guard.py` once per payload of F2 with
  `TECBOT_AGY_AUTO_APPROVE`, `TECBOT_AGY_GUARD_LOG` (a temporary file) and
  `TECBOT_AGY_INBOX` (a temporary done-check folder) set per case. It lists
  every file under `<TECBOT_AGY_DIR>` with size and modification time
  before and after, and exits `1` when anything changed. It replaces the
  home directory, the scratch worktree, the done-check folder and the
  template's other trusted entries with `<HOME>`, `<WORKTREE>`,
  `<DONE_CHECK>` and `<TRUSTED_n>`, and writes `expected-decisions.json`,
  `expected-settings.json` and `source.json` (the SHA-256 of each script,
  the template, `hooks.json` and the allowlist, and the capture date). The
  output is committed as is; rerunning it on unchanged scripts gives no
  diff.
- [ ] F2. `test/herdr/fixtures/agy/payloads.json`, written by the Build: at
  least 150 payloads covering every case of `tests/test_agy_guard.py`, a
  matching and a near-miss command for each allowlist rule, an accepted and
  a refused token for each placeholder, each metacharacter class, each
  deny label in `run_command` and in a file tool, `BypassSandbox` true and
  false, and auto-approve on and off.
- [ ] F3. A parity test in `bun run check` substitutes the placeholders and
  requires, for every payload, the same decision and reason from
  `decide` as in `expected-decisions.json`; the settings of K2 equal
  `expected-settings.json` when `trusted_workspaces` is the `<TRUSTED_n>`
  list; and the allowlist rules of K1 equal the captured allowlist rules,
  comments excluded, with only the `<inbox-check>` to `<done-check>`
  rename. `hooks.json` differs by design in its command and group key only.
- [ ] F4. One named test per deny rule, each with a mutation in section 11:
  `sudo` bare and by path; `rm` with `-rf`, `-fr`, `-r -f`, `-Rf` and
  `--recursive --force`; `.env` in a command, in `Cwd` and in a file tool
  path; `.ssh`; `.agents`; a hard deny that still wins with auto-approve on
  and the command allowlisted. And one test per fail-closed case of K4: a
  payload that is not JSON, a missing state file, a state out of shape, a
  thrown error.
- [ ] F5. The TS guard is at least as strict as `agy-guard.py`: on every
  payload of F2 its decision is never looser in the order deny, then
  `force_ask`, then `allow`, then none; equality is required except for the
  stricter cases this contract names (K4's missing or invalid state).

Security (Spec 6):

- [ ] S1. The policy comes only from Demerzel's source (K1) and the user's
  own `config.json` (C1), never from the project, `.radiant.json`, Radiant
  or the task.
- [ ] S2. For agy, `--settings` is the per-task file Demerzel writes from
  K1; the Spec states its permissions, and Demerzel adds no other
  permission, mode or trust flag (decision O2; `--mode plan` of M4 only
  restricts).
- [ ] S3. `env` values travel on the herdr command line and are recorded in
  `recorded`; the Spec says they are not for secrets.
- [ ] S4. The settings file, the guard state and the guard log live in
  `logs/<id>/`, outside the worktree; the guard denies any agy access to
  `.agents`, so the agent cannot edit its own hook.

Boundary (output 4):

- [ ] B1. `src/core/` still imports nothing from `src/herdr/` or
  `src/radiant/`, names no Radiant file and knows no `cli`, effort list or
  role access; `bun run test:core` still runs with only `git` and `bun` on
  `PATH`.
- [ ] B2. `src/herdr/` still names no Radiant path or artifact; the facts
  reach it only through the constructor, from `src/cli/run.ts`.
- [ ] B3. The process boundary test keeps its four allowed files unchanged;
  `hook.ts` starts no process; the capture script is under `test/` and
  outside `bun run check`.

Real herdr scenario (output 8), isolated `dz-test-*` server, `agent start`
refused by the shim:

- [ ] Z1. It never reads or writes session `lab` or the owner's herdr
  configuration, and prints `ownerSessionsTouched: false`.
- [ ] Z2. An agy dispatch opens a tab in the project workspace through the
  real herdr with two `--env` pairs, which herdr accepts, and ends
  `launch-failed` at `agent start` with `created` exactly `worktree`,
  `tab`, `pane`, the guard files present before the tab.
- [ ] Z3. The checks the scenario has today still pass.

Architecture model (output 10), in the same PR as the code it describes:

- [ ] A1. `model.c4`: a new external system `agy` ('Antigravity CLI (agy)',
  `External / CLI harness`); a new container `demerzel.agyGuard` ('agy
  guard hook', the hook entry and engine of K3 and K4, run by agy per tool
  call); relationships `demerzel.herdrBackend` to `demerzel.agyGuard`
  ('installs per task with settings and state'), `agy .sync
  demerzel.agyGuard` ('asks before every tool call'), `demerzel.agyGuard
  .data-flow demerzel.registryStore` ('appends the guard log'),
  `herdr .async agy`, `agy .data-flow demerzel.registryStore`; the `radiant`
  and `radiantIntegration` descriptions say the catalog includes each
  adapter's `cli` and `efforts` and each role's `access`; `demerzel.cli` to
  `demerzel.herdrBackend` says it composes the backend from herdr config
  and adapter launch facts; `userConfig` mentions `herdr.launch`. `agy` and
  `demerzel.agyGuard` join the `include` lists of view `index` (the
  external) and view `containers` (both). In the split, unit 1 adds
  `demerzel.agyGuard` and its install relationship; unit 2 adds the rest.
- [ ] A2. UC-DMZ-01 gains conditional steps, in the existing "when ..."
  style: the catalog read includes `cli`, `efforts` and role `access`;
  "when the cli is agy: write settings, install and check the guard"; "create
  unit tab with configured env and start agy with --settings, the mode of a
  read-only role and --model". UC-DMZ-06's verification step names the
  recorded `cli` (Claude Code identity or agy guard files). No new UC ID,
  so `check-model.ts` is unchanged.
- [ ] A3. `docs/architecture/README.md`: the context count of externals,
  the element table rows of `demerzel.herdrBackend` and
  `demerzel.agyGuard`, the external systems paragraph, the user
  configuration paragraph and the UC-DMZ-01 and UC-DMZ-06 runtime text;
  `generated/text-alternatives.md` regenerated with
  `text-alternatives.sh --write`, and `--check` passing.

Messages:

- [ ] L1. Every new or changed message, reason, refusal and `next` is in
  English; the route's `sem suporte no backend` becomes the H3 reason. The
  guard's reasons keep the `agy-guard:` prefix and wording of the captured
  version, so F3 compares them as they are.

## 8. Engineering Check

| Baseline | Status | Application in this task | Evidence |
| --- | --- | --- | --- |
| EB-01 Deliberate complexity | REQUIRED | Facts through one constructor argument; three `cli` branches; the whole agy policy in one data module; the guard a pure function with a thin hook entry | Diff review; boundary tests; K1 literal scan |
| EB-02 Correctness and contracts | REQUIRED | Guard before the tab, checked, never after; launch data recorded before the first effect and never re-read; legacy tasks keep their postcondition; the TS guard matches the captured Python guard | G8 order test; P2 legacy fixtures; G7 no-effect test; F3 parity |
| EB-03 Verification and tests | REQUIRED | Fake herdr in `check`; golden fixtures of the owner's scripts; real herdr in the scenario; real agy in the probes and the smoke; red proofs on `5318475` | Section 11 |
| EB-04 Security and privacy | REQUIRED | Guard fails closed, hard denies first, never looser than the Python guard; policy only from source and user config; launch files outside the worktree; env not for secrets; no owner path in source or tests | F4, F5, K4 tests; S1 to S4 tests; Spec 6 readback; security critique in another vendor |
| EB-05 Maintainability | REQUIRED | No harness list in `src/herdr/`; a new adapter with a known `cli` needs no code; one policy module instead of four files outside CI | H5 scan; H6 synthetic adapter test; K1 scan |
| EB-06 Dependencies | REQUIRED | None added; the hook runs on the `bun` that already runs Demerzel | `bun.lock` and `package.json` with no diff; K6 test |
| EB-07 Diagnosis | REQUIRED | Unsupported harness names the harness and its `cli`; an install failure names the step and file; every guard decision is logged per task | Whole-message assertions on route reasons and `backend_error`; guard log test |
| EB-08 Experience and efficiency | APPLICABLE | agy units open in the owner's project workspace like the others; the hook starts within its 10 s limit | Scenario Z2; probe Q1; smoke |

### Practices

| Practice | Serves | Why it applies here | Evidence |
| --- | --- | --- | --- |
| `ports-and-adapters` | EB-05 | The `Backend` port changes (`harnessSupport`, `logDir`, `preparation` in the check) | Port diff; B1, B2 |
| `solid-lsp` | EB-02 | The fake backend substitutes the herdr backend in the core suite and must answer `harnessSupport` with the same shape | Core suite against the fake; herdr suite against the fake herdr |
| `test-strategy` | EB-03 | Proof at four layers: golden fixtures, fakes, real herdr, real agy | Section 11 |

## 9. Project-specific constraints

- Bun and strict TypeScript, without loosening `tsconfig.json`.
- Every process under test runs with `HOME`, `XDG_STATE_HOME` and
  `XDG_CONFIG_HOME` in the test's own folders; isolated Git as in TC-0001.
- The hook entry is tested as agy runs it: `bun src/herdr/agy/hook.ts <state>`
  with the payload on stdin, from a test, for the fail-closed cases of F4
  and one allow, one deny and one silent case; the rest of the guard is
  tested through `decide`.
- A fake used as evidence for a herdr property (the `--env` flag repeated,
  the tab answer) has that property checked by scenario Z2.
- `test/herdr/agy.test.ts`, the AC-agy-2 and AC-agy-4 tests, and every
  helper it loads run on `5318475`: it calls only `prepare`, `launch` and
  `snapshot`, never `harnessSupport` or `verifyLaunch`; it imports from
  `src/` only modules and names that exist at `5318475`, as values, with
  new types imported with `import type` only; and `test/herdr/helpers/*.ts`
  gain no runtime import of a new `src/` module. Behavior that needs the new
  port (`harnessSupport`, P1 to P3, config) or the new modules of
  `src/herdr/agy/` is tested in other files.
- Tests that need adapter facts or role access read them from the pinned
  checkout in `DEMERZEL_RADIANT_ROOT` (test/radiant) or build them from a
  temporary copy; none hardcodes the section 3 table.
- Fixtures hold no owner home, user name or private path: F1 replaces them
  with placeholders, and a test fails when a fixture holds `/Users/` or
  `/home/`.
- New messages are in English (owner rule); untouched Portuguese stays.
- Each test names the behavior it protects and the regression that would
  make it fail (Spec 7).

## 10. Dependency policy

### New runtime dependency allowed?

`NO`. No development dependency either. The guard hook runs on the `bun`
executable that already runs Demerzel; Demerzel's agy path has no
`python3`. The capture script calls the owner's `python3` and shell
scripts once, on the owner's Mac, outside `bun run check`. If a dependency
seems necessary, it is `HOLD`.

## 11. Verification plan

### Probes, by the orchestrator before the Build

With the owner present, real agy 1.5.23, a scratch repository, no session
`lab`; each result goes in the unit 1 report:

- Q1: a `.agents/hooks.json` whose command is
  `'<bun>' '<a TS file>' '<state>'`, written as K6 says, runs on the first
  tool call of an agy session started under the same `/tmp` shim and
  `LC_ALL=C`, and its decision is honored (a deny of a harmless command).
- Q2: the same hook pointing at a missing file, and at a script that exits
  `1` with no output: record whether agy blocks, asks or proceeds.
- Q3: an agy session started with `--settings` (the owner's filtered
  file, `agentMode: auto`) and `--mode plan` is asked to write
  `.radiant/reports/probe.md`, ignored by Git: record whether it writes it,
  asks a human first, or cannot.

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
grep -rnE "tecbot|/Users/|\.local/share" src/ test/herdr/fixtures/agy/*.json   (no match)
```

`<radiant>` is any clean checkout of `faelplg/radiant` at the pin; the
owner's `~/workspaces/github/faelplg/radiant` is one today.

### Parity capture

The Build runs `bun test/herdr/fixtures/agy/capture.ts ~/.local/share/tecbot-agy`
once, commits its output, runs it a second time and shows
`git diff --exit-code test/herdr/fixtures/agy` passing, and records in the
report the SHA-256 values of `source.json`, the agy and Python versions,
and the before-and-after listing check of F1.

### Red proofs of AC-agy-2 and AC-agy-4

The AC-agy-2 and AC-agy-4 tests live in `test/herdr/agy.test.ts`, under the
limits of section 9. They construct `new HerdrBackend(env, config, facts)`
(H3), which `5318475` reads as `(env, config, options)` with harmless
unknown options, and use only `prepare`, `launch` and `snapshot` through the
fake herdr. AC-agy-2 asserts the agy launch of G2 to G8 for a `write` role;
AC-agy-4 asserts `--mode plan` on the `agent start` argv for a `read` role
and no `--mode` for a `write` role. At `5318475` both fail on an assertion
about the agy launch (the outcome is `failed` with
`harness sem lançamento no backend herdr: agy` and no `tab create`), never
on a missing export, a `TypeError` or a syntax error; a red run that fails
any other way does not count, and the Build fixes the test until it fails
by assertion. The Build:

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
report carries the links to the green runs on each Build PR.

### Focused verification

- AC-agy-1 and G1 to G8, in the fake herdr: an agy dispatch through the CLI
  over a fixture consumer whose `routing.json` routes to `agy` (and one to
  `agy-claude`), with a `herdr.launch.agy` block: launched, tab in the
  project workspace, `--cwd` the worktree, the `--env` pairs of G4,
  `agent start --kind agy ... -- --settings <file> --model <id>`, the
  files of G8 present at `tab create`, `created` `worktree`, `tab`, `pane`,
  `agent`; the settings file holds the configured trusted workspaces, then
  the worktree, and no `tecbot` key.
- G7: `.agents` tracked; a different `hooks.json` already present; an
  `.agents` that is a symlink; a `hooks.json` replaced by a symlink between
  G2 and G3 (through a test seam of the installer); an exclude file that
  cannot be written; a `.agents` that still shows in `git status`; a hook
  path holding `'`: each `launch-failed`, exit `1`, no herdr effect call.
- M1 to M4: a unit with role `radiant-grill` (`read` at the pin) gets
  `--mode plan`; `radiant-dev` (`write`) gets none; a direct core caller
  with an unknown role gets `--mode plan`; `agents.json` with an access out
  of shape in a temporary copy is `validator-failed`; a `claude` or `codex`
  unit with a `read` role gets no mode.
- H3 and L1: agy routed with a synthetic `cli` the backend cannot launch is
  skipped with the H3 reason; with a fallback candidate in the rule, that
  candidate is chosen instead.
- H6: a synthetic adapter `codex-next` with `cli: codex` in a temporary
  copy of the pinned adapters is dispatched with the Codex argv; one with
  `cli: gemini` is skipped with its reason.
- C1 and C2: each invalid `herdr.launch` shape, for `status` and
  `dispatch`, `config-invalid`, exit `2`, no effect, the message never
  holding an `env` value.
- E1 to E3: effort applied for `claude` and `codex` from the adapter lists
  read at the pin; omitted for agy with its reason; never on the agy argv.
- K1 to K7 and F3 to F5: the parity test, the deny-rule tests, the
  fail-closed tests, the hook run as a process, the literal scan of K1.
- P1 to P3: `resume` of an agy task with the guard present (sent), with
  `hooks.json` removed or changed, and with the recorded hook script
  missing (`launch-failed`, not sent); legacy Claude Code and Codex task
  fixtures without `cli` (postcondition, and no call).
- G9: `close --discard-worktree` of an agy task with `.agents/` present
  removes the worktree, exit `0`.
- H4: `status`, `close` and `resume` run with `radiant.root` absent from the
  configuration.

### Mutation

The Build breaks each rule on purpose, shows a test failing, and undoes it,
recording the commit before the break and the exit code:

- each deny rule of F4 removed or weakened, one at a time (`sudo`, `rm`
  with `r` and `f`, `dotenv`, `ssh`, `hook-config`);
- the allowlist looked up before the denies (K7);
- the hook printing nothing, or `allow`, on a parse error or a missing
  state (K4);
- the metacharacter rejection removed from the chain splitter, and the
  `relpath` placeholder accepting `..` (K3, the five functions
  `mutation_check.py` covers);
- auto-approve read from the payload instead of the state (K5);
- a `tecbot` key or a different key order in the settings (K2, F3);
- the guard install after `tab create` (G8);
- the G3 check skipped, or accepting a symlink for `.agents`, `hooks.json`,
  the settings file or the state;
- `PATH` empty producing a trailing `:` (G4);
- `cli` not recorded for a `claude` or `codex` launch (G0);
- `--settings` or `--model` dropped from the agy argv, or an effort flag
  added (G6, E2);
- `--mode plan` missing for a `read` role, present for a `write` role, or
  added for `claude` (M3, M4, G10);
- an unknown role starting without plan mode (M3);
- `PATH` not prepended, or an `env` pair dropped (G4);
- `cli` read from the harness name instead of the facts (H3);
- a `KIND`-like table reintroduced in `src/herdr/` (H5);
- `verifyLaunch` keyed on the harness name, or the legacy `worktreeName`
  rule removed (P1, P2);
- the agy guard check dropped from `verifyLaunch` (P3).

### Readback

- Reopen a task recorded by an agy dispatch and check `preparation`
  against G1 and M3, and `created` and `backend_ids` against Spec 2.5.
- Reopen the written settings file, `hooks.json` and guard state of that
  task against K2, K5 and K6.
- Reopen Spec 0.21, Plan 0.16 and the architecture README against output 1
  and A1 to A3.
- `git diff --stat <entry commit>` and `git status --porcelain`: no change
  outside section 4.

### Smoke, by the orchestrator

With the owner present, on its own `dz-smoke-*` server and the owner's real
`herdr.launch.agy` (the `/tmp/tecbot-agy/shim` shim checked to exist first,
`LC_ALL=C`) in a `DEMERZEL_SMOKE_CONFIG` file:
`DEMERZEL_SMOKE_HARNESSES=agy DEMERZEL_SMOKE_COUNT=1 DEMERZEL_RADIANT_ROOT=<radiant> DEMERZEL_SMOKE_REPO=<throwaway repository> bun run smoke:herdr`,
once with the default `write` role and once with
`DEMERZEL_SMOKE_ROLE=radiant-grill`. agy is launched through Demerzel as a
tab of the project workspace; `<logDir>/agy-guard.log` shows the first tool
call checked by the TS hook; the agent reads the prepared file and writes
its return (for the `read` role, as probe Q3 found); and `close` keeps the
workspace. Recorded in the report: the agy version, the model ID used
(Gemini, from the `agy` adapter, while agy's Claude quota is out, per the
issue), and every human intervention, including sandbox-escape approvals
(known limit).

### Independent critique

`REQUIRED`, by the orchestrator outside each Build, after its Completion
report and green CI: a `radiant-verifier` in a vendor other than the
Build's, by the adapters' `vendor` field (the Build is expected on Codex,
so `claude-code` or `agy-claude`), chosen by the owner, run in a named tab
of the `demerzel` workspace in herdr `lab`, reading this contract, Spec
0.21, the diff against the entry commit and the report. For unit 1 (or the
guard and security part of a single PR) the critique also covers K1 to K7,
G2, G3 and S1 to S4 in a vendor other than the contract author's and the
Build's, and the verifier runs the parity tests and reruns F1's capture
against `~/.local/share/tecbot-agy`, showing no fixture diff. Objections and
what was done with each go in the report. External prerequisites: herdr in
session `lab`, the chosen harness authenticated.

## 12. Acceptance criteria

The task can only be declared `DONE` when:

- [ ] Spec 0.21 and Plan 0.16 carry every item of output 1, written before
  the first code commit;
- [ ] probes Q1 to Q3 are recorded, and none of them hit a `HOLD` of
  section 13;
- [ ] each requirement H1 to H6, E1 to E3, M1 to M4, C1 to C4, K1 to K7, G0
  to G10, P1 to P3, F1 to F5, S1 to S4, B1 to B3, Z1 to Z3, A1 to A3 and L1
  has a test or evidence, linked in the traceability table;
- [ ] AC-agy-1: an agy-routed unit is launched in a herdr tab of the
  project workspace with the guard installed by Demerzel before
  `tab create`, in the fake herdr (G8) and with real agy in the smoke;
- [ ] AC-agy-2: the backend test of agy launch fails on `5318475` by
  assertion and passes on the PR head, both recorded per section 11;
- [ ] AC-agy-3: `claude-code`, `codex`, `agy`, `agy-claude` and
  `agy-orchestrator` all get their kind and efforts from the pinned
  adapters, and the H5 scan finds no harness list in `src/herdr/`;
- [ ] AC-agy-4: a unit whose role has `access: read` starts agy with
  `--mode plan` and a `write` role without it; the test fails on `5318475`
  by assertion and passes on the PR head, both recorded per section 11;
- [ ] the guard parity: F3 passes on the committed fixtures, F5 finds no
  looser decision, and the capture rerun gives no diff;
- [ ] #60: a synthetic adapter with a known `cli` is dispatched with no
  source change (H6);
- [ ] `bun run check` passes in a clean clone with
  `DEMERZEL_RADIANT_ROOT` at the pin, and `bun run test:core` still runs
  without `python3`;
- [ ] the CI `check` and architecture workflows passed on each Build PR;
- [ ] `bun run scenario:herdr` passed with `ownerSessionsTouched: false`,
  herdr version in the report;
- [ ] the smoke ran with real agy for a `write` and a `read` role, with the
  model and interventions recorded;
- [ ] the mutations of section 11 were shown failing;
- [ ] the independent critiques were done in another vendor, each objection
  accepted with a fix or declined with a reason;
- [ ] all applicable checks in section 11 pass;
- [ ] there was no change outside the Allowed scope;
- [ ] relevant limitations are recorded;
- [ ] the final evidence was read, not just presumed from the exit code.

## 13. HOLD conditions

Stop and ask for a decision when:

- any requirement needs a Radiant change: a new adapter field, a changed
  `cli`, `efforts` or `access` meaning, or a pin bump;
- a new dependency, runtime or secret seems necessary;
- probe Q1 shows agy cannot run the `bun` hook (Seatbelt or otherwise); the
  fallback, keeping a Python hook, reopens refinement 6;
- probe Q2 shows agy proceeds without a decision when the hook cannot
  start, and the owner has not accepted that as a limit;
- probe Q3 shows a `--mode plan` session cannot write its return file even
  with a human approval, which reopens decision O3;
- a payload of F2 gives a decision the TS guard cannot reproduce without
  copying a behavior that this contract would call a defect;
- the capture finds a change under `~/.local/share/tecbot-agy`;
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
  configuration, the owner's scripts or session `lab`;
- a unit would not finish, with its critique round and CI, by 2026-12-11.

`HOLD` is a valid result.

## 14. FAIL conditions

Mark `FAIL` when:

- the criteria of section 12 cannot be met;
- verification shows a regression in the core, the herdr backend, the CLI,
  the preparation or the Radiant integration;
- an agy tab opens, or `agent start` runs, before the guard is installed
  and the G3 check passed;
- the TS guard gives a looser decision than the captured Python guard on
  any payload, or fails open on any error;
- a `claude` or `codex` launch changes its argv, cwd or postcondition;
- a refusal of C2 or H3 leaves an effect;
- a harness list or effort list remains in `src/herdr/`.

Do not disguise `FAIL` as `DONE WITH NOTES`.

## 15. Change budget

The agent may:

- organize `src/herdr/` and its tests as the work needs, for example a
  `src/herdr/launch.ts` for the per-`cli` argv, within the module split of
  K1 to K4;
- extend the fake herdr and the Radiant fixture with agy routes, role
  access and the `--env` and guard-file records;
- write Spec 0.21 and Plan 0.16 exactly as output 1 says.

The agent may not, without HOLD:

- change a read-only path or this contract;
- change the Spec or the Plan beyond output 1;
- change the stack or the CI;
- add features not asked for, such as launch settings or a guard for other
  CLIs, another agy mode, prompt auto-approval beyond the ported allowlist,
  a new allowlist rule, or cleanup of launch files.

## 16. Completion report

Written in the verification report of output 11, with Status (`DONE`,
`HOLD` or `FAIL`), Changed, Verification evidence, Engineering notes,
Remaining limitations and Learn Back candidate, in the format of the Radiant
Task Contract template at the reference above. The contract's `DONE` waits
for the green CI, the smoke and the independent critiques.

Known limitations, to record in the report:

- an agy unit does not run unattended: the guard auto-approves only the
  read-only group, and only when the user turns it on, so sandbox-escape
  requests wait for a human in the tab;
- two copies of the policy exist until the follow-up below: Demerzel's
  module and the owner's scripts, used by Tecbot's manual dispatches. The
  fixtures pin the module to the scripts as captured; a later change to
  the scripts shows only when F1 is rerun, which the critique of each
  guard change does;
- read-only roles depend on agy's plan mode; Radiant records that an
  unrecognized mode silently runs in `auto`, so a future agy that renames
  `plan` loses the restriction without an error, until the smoke shows it;
- the result of probe Q3 for the return file of a read-only unit;
- the result of probe Q2 when the hook cannot start; P1 checks at `resume`
  that the `bun` executable and `hook.ts` still exist, but a `bun` removed
  while the agent works is not detected;
- the hook command names the `bun` executable and the Demerzel checkout of
  the dispatch; moving or switching that checkout while a unit runs
  changes the hook the unit gets;
- `route.ts` still ignores `vendor` independence; proposed follow-up issue,
  per Radiant's routing note;
- Demerzel adds `.agents/` to the main checkout's `info/exclude`, shared by
  every worktree of the project;
- the settings file, guard state and guard log stay in `logs/<id>/` after
  `close`;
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

Proposed follow-up, not in scope: the owner's scripts in
`~/.local/share/tecbot-agy/` become thin wrappers over Demerzel's policy
(for example a `demerzel` command that writes the settings or installs the
guard for a given worktree), so one policy serves both paths and the
fixtures stop being needed.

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
3. **2026-12-07, 18:37:** agy enters through the Radiant adapters in #60,
   which closes #76 in the same PR; done-check
   `DEMERZEL_RADIANT_ROOT=~/workspaces/github/faelplg/radiant bun run check`;
   known limits: sandbox-escape requests still need a human, and the live
   smoke uses agy with Gemini while its Claude quota is out, recording the
   model. **Contract impact:** section 11 smoke, section 16 limits; the
   split of section 4 keeps both `Closes` in the PR of unit 2.
4. **2026-12-07, 22:40, O1 (card t740s3519):** "Tecbot default, Rafael
   skipped O1; reversible on his word". The revision 2 recommendation, the
   user's configured before-tab commands, stood until decision 5.
5. **2026-12-07, 22:44, O1, superseding decision 4 (card t743u):** "Reescreve
   em typescript então. Seja esperto nessa." ("Then rewrite it in
   TypeScript. Be smart about it.") Demerzel does the agy session
   preparation in TypeScript, the settings, the agy-only filtering and the
   guard install, instead of calling the owner's scripts; Tecbot's design
   rules with it: one policy module, parity on golden fixtures captured
   from the current scripts, a choice on the executed hook, a security
   critique in another vendor, the wrapper follow-up, and no new
   dependency, runtime, Radiant change or ADR. **Contract impact:**
   objective; K1 to K7, F1 to F5, G1 to G3, S1, S2, S4, C1 and C3; outputs
   12 to 14; non-goals 2 and 3; section 4 split; probes Q1 and Q2;
   refinements 6 to 8; the dropped T1 tokens of revision 2.
6. **2026-12-07, 22:40, O2 (card t740s3519):** "O2: libera a exceção do
   --settings do agy" ("O2: allow the agy --settings exception"). Approved
   exception to Spec 2.5 and 6, only for agy's `--settings` file.
   **Contract impact:** S2, G6, output 1 (Spec 2.5 and 6).
7. **2026-12-07, 22:40, O3 (card t740s3519):** "O3: --mode plan entra
   agora" ("O3: --mode plan goes in now"). Passing `--mode plan` for
   read-only roles (`access: read` in Radiant's `agents.json`, per
   Radiant's agy README) is in this scope, no longer a follow-up.
   **Contract impact:** objective, M1 to M4, AC-agy-4 and its red proof,
   G6, probe Q3, smoke with a `read` role; the follow-up of revision 2 is
   removed.
8. **2026-12-07, 22:40, O4 (card t740s3519):** "O4: harnessSupport com
   motivo" ("O4: harnessSupport with a reason"). `supportsHarness` becomes
   `harnessSupport` with a reason. **Contract impact:** H3, output 4, L1.

### Open for the owner

Decided before activation; until then the status is `HOLD`.

- **S. The split.** Recommended: two units, two PRs, as section 4
  "Execution units" proposes (unit 1, the TS port with parity, about 1,950
  hand-written and 700 generated lines, `Closes` a new issue; unit 2, the
  dispatch, about 1,850 lines, `Closes #60` and `#76`). Discarded: one PR of
  about 4,500 lines, which does not fit by 2026-12-11 with its critique and
  CI; a third PR for #60 alone, which cannot close #60.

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
   reading of the hook's behavior; the behavior is proven by the parity
   tests.
4. **Launch files live in the task's `logs/<id>/`**, beside `prepare.log`,
   outside the worktree, so the agent cannot edit its own settings or guard
   state. Discarded: inside the worktree's `.agents/`; a parallel state
   tree.
5. **The `herdr.launch` block accepts only `agy`, and every key in it is
   optional.** An agy unit launches with safe defaults (only its worktree
   trusted, auto-approve off) when the block is absent, so `harnessSupport`
   needs no configuration reason. Discarded: a generic block for every
   `cli`, with no user; requiring the block, which only the owner's shim
   needs.
6. **The hook agy runs is Demerzel's TypeScript, on the `bun` that runs
   Demerzel** (Tecbot rule 3, option b). The policy then has one source,
   K1, read by the settings writer, the installer and the guard, and the
   guard is tested in `bun run check` on every PR. It adds no runtime,
   since Demerzel already needs `bun`, and keeps the Python guard's
   strictness: fail closed, 10 s limit, hard denies first, one test per
   deny, never looser on any captured payload (F4, F5). Discarded: option
   a, keeping `agy-guard.py` as the executed hook, which leaves the
   deciding code in another language outside this repository and its CI,
   makes the dispatch depend on a file under the owner's home at runtime,
   and needs a generated-data bridge or cross-language parity tests in
   every check to avoid drift; `python3` in the hook path when Demerzel's
   agy path otherwise needs none. If probe Q1 refutes option b, this
   refinement reopens (section 13).
7. **Golden fixtures instead of calling the scripts in tests.** The CI has
   no `~/.local/share`, so the check compares against committed output of
   one capture run; the verifier's rerun of the capture catches drift.
   Discarded: running the owner's scripts from `bun run check`; writing
   expected values by hand, which would test the port against itself.
8. **Owner-specific values come from configuration, not the policy.** The
   trusted workspaces, the auto-approve switch and the done-check folder
   are the owner's; the policy keeps only rules. Auto-approve defaults to
   off, and the state file replaces the walk up from `Cwd`, so a stray
   flag file in a parent folder can no longer turn it on. Discarded:
   copying the owner's template and inbox path into the source.
9. **An unknown role starts in plan mode.** Only a direct core caller can
   have one; the stricter mode is the safe default. Discarded: refusing the
   launch, which would break the smoke and direct callers for no safety
   gain; `write`, which would fail open.
