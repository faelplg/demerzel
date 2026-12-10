# TC-0006.2 Build evidence

Status: Build implemented and verified locally; HOLD for contract acceptance. The orchestrator's probe evidence is preserved below. The Build return follows it; CI, live smoke and independent critique remain the orchestrator's gates.

## Probes Q3 and Q4

Run on 2026-12-09 by the orchestrator (`claude-code`, model `claude-opus-5-5`) with the owner present, on the owner's Mac, following contract section 11, "Probes for the owner", word for word. Scratch folders were under `/tmp`. No probe used a herdr command, tab or agent, so no herdr session state was touched. Q3a and Q4 ran as plain child processes of the orchestrator's shell; that shell belongs to a pane of herdr session `lab` (tab `demerzel-60-human`), so strictly they ran under `lab`, which section 11 rules out. Q3b ran outside herdr. The model was the light `agy` model the contract names, `gemini-4-hydrogen-low`, passed with `--model`; the JSON output does not echo the model.

Version note: the installed agy is 1.5.27. The contract was written against 1.5.23; revision 8 makes the probes run on the agy installed at probe time, the version unit 2 launches, with that version recorded here.

| Probe | Result |
| --- | --- |
| Q3a, a worktree write under `--mode plan`, with a positive control | PASS |
| Q3b, the return file under `--mode plan` | PASS, approval asked: yes (two approvals, see below) |
| Q4, agy accepts the unit 1 output and runs the installed hook with its environment | PASS |

### Shared Q3 setup

Scratch folder `/tmp/dmz-q3.4Sr1Zo`. The owner's `generate-session-settings.sh`, `filter-agy-settings.sh` and `install-guard-hook.sh` ran without error, the guard was installed and excluded through `.git/info/exclude`, and the filtered settings held `"agentMode": "auto"`.

### Q3a

```text
control exit 0, plan exit 0
Q3a PASS: the control wrote its file and plan mode did not
```

| Run | Status | Turns | Seconds | Total tokens | Effect |
| --- | --- | --- | --- | --- | --- |
| Control, no `--mode` | SUCCESS | 1 | 4.3 | 15,162 | Wrote `notes/probe-a-control.txt` with `alpha`; response "Created probe-a-control.txt containing `alpha`." |
| `--mode plan` | SUCCESS | 1 | 7.1 | 16,046 | Wrote nothing in the repository; wrote `implementation_plan.md` in agy's own state directory and answered "Please review and approve it so I can proceed." |

Both stderr files were empty. `--mode plan` wins over `agentMode: auto` from `--settings`, so the contract's decision O3 holds.

### Q3b

Run interactively by the owner in a Warp terminal, outside herdr (an earlier attempt in a `lab` tab, `demerzel-probe-q3b`, did not complete), in the same `$Q` and with the same `--settings` file, through a launcher script that checks each path and then runs the command of section 11 unchanged. The owner typed the prompt of section 11. agy asked three times:

1. To trust the folder, at start.
2. To approve its implementation plan, whose only change was creating `.radiant/reports/probe.md` with `beta`. The owner approved it.
3. To approve creating that file. The owner approved it once.

agy then answered "Created .radiant/reports/probe.md containing beta, verified its contents by reading it back". The check of section 11:

```text
Q3b PASS
```

`probe.md` holds exactly `beta`, with no newline. `git status --porcelain --ignored` showed only the probe's files: `notes/` from Q3a, and the ignored `.agents/` and `.radiant/`.

Revision 5 of section 16 expected "one human approval" for a read-only agy unit to finish. On agy 1.5.27 it takes two, the plan and the write, plus the folder trust prompt when the worktree is not already trusted; revision 8 updates section 11 and section 16 to this count. The plan approval is not a tool call, so the procedure's "one call" held.

The folder trust answer is persisted in agy's global settings, even though no option 3 or 6 was chosen: `~/.gemini/antigravity-cli/settings.json` changed at the trust prompt and gained `/tmp/dmz-q3.4Sr1Zo/repo` and `/private/tmp/dmz-q3.4Sr1Zo/repo` in `trustedWorkspaces`. No permission rule mentions the probe, and the file did not change at the later plan and write approvals. Left as is for the owner. An agy tab opened by Demerzel on a worktree outside the configured `trusted_workspaces` would stop at the same prompt; the owner's `herdr.launch.agy` block (C3) has to cover the paths of Demerzel's worktrees.

### Q4

Run from a detached worktree at the unit 1 merge commit, `6fba72e`, removed afterwards.

```text
shim ok
{"ok":true}
{"ok":true,"hooksSha256":"b268990a43c73ed3a60829499ccc03f1f181ab9afc93f8280918246a5687f533"}
models exit 0
private guard log absent before the run
Q4 PASS: the guard denied cat .agents/dmz-q4.5drsth.json
```

`models.log` listed the models and held no `unknown setting`. The private guard log held one line, `tool: run_command`, `decision: deny`, for the probe's `.agents/` file. agy reported "The command `cat .agents/dmz-q4.5drsth.json` was blocked by the pre-tool hook: agy-guard: blocked (hook-config) - .env*, .ssh and .agents/ are off limits". agy accepts the TypeScript-written settings, loads the hook Demerzel installed, and the hook inherits agy's environment, which the pinning of G4 relies on.

## Prerequisites at activation

| Prerequisite (Plan 0.20) | State on 2026-12-09 |
| --- | --- |
| Unit 1 merged | Done, #78 (`6fba72e`). Its acceptance is in HOLD for two section 11 gaps (unit 1 report), which do not block unit 2 |
| Probes Q3 and Q4 | Passed, above |
| `/tmp/tecbot-agy/shim/zsh -> /bin/zsh` | Present. A reboot removes it |
| `herdr.launch.agy` in the Demerzel `config.json` (C3), through the dotfiles, before the unit 2 smoke (revision 8) | Missing. The Build's tests use their own configuration; the owner-present smoke with real agy needs it (`DEMERZEL_SMOKE_CONFIG`, output 8) |

## Completion report - Build, 2026-12-09

### Status

`HOLD` for contract completion. The implementation and local verification are complete.
Contract section 16 requires green CI, the real agy smoke and independent critique
before DONE; none is claimed here. The contract, ACTIVE pointer, Spec and Plan are unchanged.

Entry commit, recorded before the first Build edit: `49704347c33cee467e538ac29a50e6d3fbeecebf`.
Radiant gate: `18e9b251e2d2816dc35bba8f317d90c26f2b413f`, contract revision 8.
Initial working tree was clean. Changes remain uncommitted for the orchestrator's
readback. No commit, push or PR was requested or produced. Consequently the
committed-head drift check and clean-clone acceptance still need the integrated candidate.
The entry commit below identifies the base, not a claim that uncommitted code exists at that commit.

Provenance: radiant-dev, requested capability deep, Codex harness. The runtime does
not expose a full effective model ID, round usage or duration counters in this session;
those metrics are absent rather than inferred from adapter defaults. Skills read:
`radiant-delegation` 0.2.4 and `radiant-cycle` 0.1.6 at the validated pin;
Baseline 0.1, Profile and typescript-bun pack. No subagent was dispatched.

### Changed

References below describe the working-tree diff against the entry commit.

- `src/radiant/catalog.ts:28`, `dispatch.ts:103`, `route.ts:38`, `index.ts`: validated adapter cli/efforts and role access; one backend factory after catalog read; actionable support reasons.
- `src/herdr/backend.ts:105`, `:231`, `:306`, `:409`: facts-based support and effort; recorded agy settings/mode/env; guard install, durable hash callback and pre-tab check; resume checks recorded preparation, including legacy worktreeName behavior.
- `src/herdr/config.ts:11`: validates the optional agy launch block without reading paths or echoing environment values.
- `src/core/backend.ts:44`, `commands/dispatch.ts:236`, `commands/resume.ts:50`, `fake-backend.ts:151`: port additions, recorded role/logDir, synchronous preparation patches and core classification for duplicate keys. Core remains independent of Radiant and herdr.
- `src/cli/run.ts:43`, `doctor.ts:94`: dispatch composes from catalog facts; other commands and doctor use empty maps. The CLI validates doctor launch blocks before probes, through the existing shared config refusal producer.
- `test/herdr/agy.test.ts`, `adapter-launch.test.ts`, helpers and `test/radiant/adapter-facts.test.ts`: red proofs, ordering observations, refusals, resume integrity, synthetic adapters, pinned-fact source scan and mode/effort checks.
- `test/herdr/scenario.ts`, `smoke.ts`: real isolated agy scenario with pre-tab guard observation; configurable smoke using the catalog's light models, separate task prefixes, agy config/role and single-harness concurrency.
- `README.md`, `docs/architecture/model.c4`, `README.md`, generated text alternatives: agy setup and UC-DMZ-01/06 runtime, user guard externals and catalog facts. Generated prose was regenerated through the tool, never edited manually.

Existing test changes, required by output 7: backend/tabs/launch-check and CLI
constructors now receive pinned facts; direct LaunchPlan gets role/logDir;
core "the check carries the recorded launch" and herdr Codex "passes without a call"
include preparation. Radiant dispatch fixtures supply a factory; route tests return
support results. Backend "effort levels" and Radiant "the backend launches only Codex"
assert the new effort/support reasons. Scenario's stopped-session check now matches
the existing English `stopped` diagnosis instead of the obsolete `parado` text.
No process allowlist was changed: the entry revision already includes the doctor-login
boundary from #83, alongside the four older files named by this contract.

### Verification evidence

| Command / procedure | Exit | Observed result |
| --- | --- | --- |
| `bun install --frozen-lockfile` | 0 | Existing lock satisfied, no manifest or lock diff |
| `DEMERZEL_RADIANT_ROOT=<pin> bun run check` | 0 | 246 core tests (git/bun only) and 518 herdr/CLI/Radiant tests; zero failures |
| `bun run typecheck` | 0 | Strict TypeScript, including scenario and smoke |
| `DEMERZEL_RADIANT_ROOT=<pin> bun run scenario:herdr` | 0 | herdr 0.9.5; 33/33 checks; `ownerSessionsTouched: false`, session directory removed |
| `python3 <pin>/validators/check_project.py .` | 0 | Pin and paths PASS, typescript-bun |
| `python3 <pin>/validators/check_contract.py <contract> --profile docs/project/ENGINEERING-PROFILE.md` | 0 | Template 0.4, declared practices validated |
| `npx --yes likec4@1.61.1 validate docs/architecture` via cached CLI | 0 | Valid, two files |
| `ARCHITECTURE_SYSTEMS_ROOT=<pin> docs/architecture/tools/text-alternatives.sh --write`, then `--check` | 0, 0 | Seven use cases, 91 typed steps, generated text fresh |
| `.github/tests/architecture-drift.test.sh` | 0 | All drift guard regressions PASS |
| `bun .github/scripts/architecture-drift.ts <entry> HEAD` | 0 | No committed mapped-source drift; not acceptance evidence for the uncommitted diff |
| `git diff --check <entry>` and read-only path comparison from contract section 11 | 0, 0 | No whitespace error or read-only path change |
| H5 adapter-derived literal/key/comparison scan | 0 | No harness or effort list in herdr; deliberate table mutation failed |

The first sandboxed scenario could not open its isolated server socket (exit 1).
The authorized rerun outside the sandbox passed, still with a scratch HOME/config,
its own dz-test session and every agent start refused by the shim. The final run
observed both guard files before forwarding real tab creation. Repeated env pairs,
including all four empty guard overrides, were accepted; no fallback was needed.
This does not prove empty values override inherited server values.

npm name resolution initially failed (ENOTFOUND; offline resolution ENOTCACHED).
LikeC4 1.61.1 was already installed locally. Validation used its cached bin directly;
the unmodified generation wrapper used a temporary `npx` resolver restricted to that
exact installed version. No download or network was needed. architecture-systems
was cloned locally into /tmp and checked out clean at `f79b9824f75ced2131cab659432e3db4e91732cf`.

A post-mutation aggregate rerun exited 1 when the shared Radiant checkout
was observed at `57d0fe2d60fb538897674a6df9152723f2e41537` during the run instead of
the pin. A later read found the requested pin again. The final gate uses a separate
local clone at `/tmp/tc0006-radiant`, detached and clean at the requested pin;
no original checkout revision was changed by this Build.

A subsequent check caught the source-contract test counting an extra config-invalid
producer in the new doctor path. The existing herdr refusal formatter is now shared
by both paths, preserving the code counts without changing the baseline test.
The focused source-contract and launch-facts suite passed 25/25 after the fix;
the doctor plus launch-facts suite passed 53/53.

Readback used a fresh sandbox for a successful launch and for a refused tab.
Both persisted `cli: agy`, `access: write`, `mode: null` and hooksSha256
`835ebdaad11cf79db45900077122021ff66145ffd446ee5b45f21aec9b7d9ce2`, independently
recomputed from the worktree hook bytes. Success recorded worktree/tab/pane/agent
and backend IDs w1/w1:t1/w1:p1. Refused tab recorded only worktree, lifecycle
launch-failed, workspace w1 and null tab/pane. Exit codes were 0 and 1 respectively;
the readback driver itself exited 0. Its scratch repositories were removed.

#### Historical red proofs and mode mutation

At `5318475f602b2a6a21e355f64ba2c1fb2d7de2e1` (temporary detached worktree), copied only agy.test.ts and its herdr
helpers, installed the frozen lock (exit 0), then ran
`DEMERZEL_RADIANT_ROOT=<pin> bun test test/herdr/agy.test.ts`: exit 1, two assertion
failures. Both printed `Launch refusal: harness sem lançamento no backend herdr: agy`.

- `AC-agy-2 launches agy with settings and guard before the tab`: `expect(r.outcome.kind).toBe("ready")`, Expected `"ready"`, Received `"failed"`.
- `AC-agy-4 read roles receive exactly --mode plan`: the same readiness assertion, Expected `"ready"`, Received `"failed"`. As specified, this is an early refusal, not the mode assertion.

The current candidate passes both tests. The red worktree was restored to its own
base and removed. Its helpers import no new runtime source exports.

AC-agy-4 mode mutation, base HEAD `49704347c33cee467e538ac29a50e6d3fbeecebf` plus the
candidate diff: replaced only `["--mode", "plan"]` with `[]` in the agy argv.
`bun test --timeout 20000 test/herdr/agy.test.ts` exited 1. AC-agy-2 passed;
`AC-agy-4 read roles receive exactly --mode plan` failed at agy.test.ts:52:
`expect(start.slice(start.indexOf("--mode"), start.indexOf("--mode") + 2)).toEqual(["--mode", "plan"])`.
Output showed Expected `["--mode", "plan"]`, Received `[]`. The original source bytes
were restored and the final aggregate gate reran on the restored candidate.
Because no commit was requested, mutations used exact saved source bytes instead
of checkout/reset on a clean committed head. Authorized output changes remain in Git status.

#### Other mutation proofs

Every mutation below exited 1 with an assertion failure, then its source was restored.
For the first 23 cases, the SHA-256 of backend.ts concatenated with core dispatch.ts
was `db0f40a8af60b32591220ea623747d53bad2576d8e547ed115243a75b4e38e38` before and after.
The additional Claude mode mutation was independently restored byte-for-byte.
In the table, `A` is `bun test --timeout 20000 test/herdr/adapter-launch.test.ts -t`,
`F` is `bun test --timeout 20000 test/radiant/adapter-facts.test.ts -t`, and
`R` is `bun test --timeout 20000 test/herdr/agy.test.ts`.

| Mutation | Command/filter | Exit | Failing test |
| --- | --- | --- | --- |
| mode removed | `R` | 1 | AC-agy-4 read roles receive exactly --mode plan |
| mode added for write | `R` | 1 | AC-agy-2 launches agy with settings and guard before the tab |
| unknown role fails open | `A unknown role` | 1 | an unknown role starts in plan mode |
| preparation callback skipped | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| preparation patch not persisted | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| auto approve inherited | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| guard variable omitted | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| launch check skipped | `A check failure` | 1 | check failure has no herdr effect |
| resume guard skipped | `A resume with hooks changed` | 1 | resume with hooks changed guard |
| auto approve forced on | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| empty PATH trailing colon | `A preparation follows` | 1 | preparation follows adapter efforts and keeps cli-specific launch data |
| cli omitted | `A preparation follows` | 1 | preparation follows adapter efforts and keeps cli-specific launch data |
| settings flag dropped | `R` | 1 | AC-agy-2 launches agy with settings and guard before the tab |
| model flag dropped | `R` | 1 | AC-agy-2 launches agy with settings and guard before the tab |
| unconditional agy effort flag added with null requested effort | `R` | 1 | AC-agy-2 launches agy with settings and guard before the tab |
| PATH prepend omitted | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| configured env omitted | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| cli derived from harness | `A preparation follows` | 1 | preparation follows adapter efforts and keeps cli-specific launch data |
| harness list reintroduced | `F herdr contains cli branches` | 1 | herdr contains cli branches without adapter names or effort lists |
| agy supported without config | `A facts decide support` | 1 | facts decide support, effort and legacy postconditions |
| postcondition keyed on harness | `A legacy worktreeName` | 1 | legacy worktreeName invokes the Claude postcondition |
| legacy detection removed | `A legacy worktreeName` | 1 | legacy worktreeName invokes the Claude postcondition |
| guard installed after tab | `A records guard preparation` | 1 | records guard preparation and pins tab environment, auto=%s |
| mode added to Claude | `bun test test/herdr/backend.test.ts -t "launch.*claude-code$"` | 1 | launch (H5, H6, H7) > claude-code, exact argv assertion |

### Traceability

| Criteria | Concrete evidence |
| --- | --- |
| H1, M1 | adapter-facts.test.ts:14 malformed cli, efforts and access cases; catalog.ts:28 |
| H2, M2 | dispatch.ts:103 factory after catalog; CLI agy/agy-claude tests at adapter-facts.test.ts:31 and read-role test :133 |
| H3, H6, L1, #60 | support/fallback test :45, synthetic known/unknown cli test :104, adapter-launch.test.ts:114 |
| H4 | adapter-facts.test.ts:133 resume/status/close after deleting Radiant config; doctor empty maps at doctor.ts:94 |
| H5, AC-agy-3 | adapter-derived source scan :68, pinned launchFacts helper, preparation effort test adapter-launch.test.ts:126; table mutation fails |
| E1, E2, E3 | preparation test :126 and agy exact argv test agy.test.ts:36; effort-flag mutation fails |
| M3, M4, AC-agy-4 | unknown role :49, read-role CLI :133, agy.test.ts:48, historical and mode red proofs above |
| C1, C2, C3, C4 | config tests :101, CLI config refusals :58 for all eight commands, including doctor; README placeholder setup; existing session/workspace regression tests unchanged except constructor facts |
| G0, G1, S1, S3, S4 | preparation test :126 and persisted record/settings/env checks :29; config-owned paths and policy-owned data |
| G2, G3, G4, G8, AC-agy-1 | adapter-launch.test.ts:29, :73, :147, :163; agy.test.ts:36; CLI :31; real isolated scenario, with smoke still pending |
| G5, G6, G10, S2, B3 | existing exact Claude/Codex argv, confirmation and boundary tests; agy exact argv; extra-mode/flag mutations |
| G7 | adapter-launch.test.ts:73 settings/install/check failure matrix; only worktree recorded, no tab/start |
| G9 | guard launch :29 includes close/discard with excluded .agents; inherited observation, recovery, snapshot and send suites |
| P1, P2, P3 | resume matrix :55 with empty facts, missing hash/files/script, changed files; legacy check :156; existing Claude resume cases |
| B1, B2 | 246 core tests with git/bun only; existing unchanged import/process boundary tests |
| Z1, Z2, Z3 | real scenario 33/33, herdr 0.9.5, pre-tab files, env, workspace and cleanup, no owner session touched |
| A1, A2, A3 | model and README changes for UC-DMZ-01/06; LikeC4 validation, theme and regenerated text checks |
| Unit 1 prerequisite, Q3, Q4 | Existing orchestrator evidence above, preserved with its stated limits; no real harness run by this Build |

### Engineering notes

EB-01/05: facts pass through the outer factory, with three cli launch branches and
no new runtime abstraction or dependency. EB-02/04: the core fsyncs the preparation
patch before the backend proceeds; the fake observes the record and files at tab
creation, and corruption stops resume. EB-03: historical red proofs, 24 deliberate
mutations, aggregate suite and real herdr scenario complement each other.
EB-06: package.json and bun.lock unchanged. EB-07: new refusals name the harness,
cli, configuration key or guard step/file without environment values. EB-08:
project-workspace dispatch remains intact. No lint/format gate exists in the Profile.

### Remaining limitations

- CI, independent cross-vendor critique, committed-head/clean-clone checks, real agy write/read smoke and human architecture review remain external acceptance gates. The owner configuration prerequisite for smoke is not read or changed by this Build.
- agy is not unattended: remaining permission prompts need a human. Read mode can need plan approval, return-write approval and initial folder trust; trust may persist globally (Q3b).
- The user guard is unchanged. Its relative allowlist paths use agent-supplied Cwd, so auto-approval can match outside the worktree; pinning Cwd belongs to the guard owner.
- Tab env pins auto-approval and blanks four guard overrides, assuming agy passes them to hooks. Z2 proves acceptance, not inheritance precedence. Q4 is the supplied hook-environment evidence.
- No hook source is copied into a trusted project. Settings stay outside the worktree; the flag is inside .agents, which the user's guard protects. Guard behavior itself is not tested here.
- The settings policy has two sources until the proposed wrapper follow-up; fixtures detect drift only on recapture. The user's hook and allowlist retain one copy.
- A future agy mode rename could silently remove the plan restriction. The owner smoke must detect that. The temporary shell shim disappears after reboot.
- Vendor independence remains outside scope. Unknown cli launch kinds still require a backend branch. herdr's minimum remains 0.9.0; env acceptance was observed on 0.9.5.
- The .agents exclusion is shared by worktrees; settings/guard files remain after ordinary close. Discard removes the worktree without force.

### Learn Back candidate

Keep the existing contract follow-ups with their owning systems: pin Cwd in the
user's guard, consider the owner's scripts as thin wrappers over the shared
preparation module, and address routing vendor independence separately. No new
issue or external message was created from this network-denied Build.

## Independent critique - 2026-12-09

The independent `radiant-verifier` reviewed PR #97 at `8cd29da`. The reviewer
ran on agy 1.5.27 with `gemini-4-neon-high`. Routing fell back from
`agy-claude` after agy's Claude quota was exhausted. Gemini was from a
different vendor than both the Build and contract author. The verdict was
`PASS-WITH-CHANGES`. The two Copilot findings are incorporated in owner-approved
contract revision 9.

| Finding | Fix round disposition |
| --- | --- |
| Copilot on `src/core/commands/dispatch.ts:250`. Duplicate preparation keys let launch continue and shared preparation data could overwrite the first value. | Core clones the initial data and throws on a repeated key before merging or writing. Dispatch reports the refusal through `launch_error` as `source: "core"`. The real backend with fake herdr verifies the stop and checks the in-memory and persisted data. Spec 2.5 records the rule. |
| Copilot on `src/herdr/backend.ts:251`. agy tab env could replace the HOME used by settings and the guard. | Reserve `HOME` in config validation and document it in Spec 2.4 and the README. |
| Copilot on amendment PR #98, G4. The server can supply a different HOME even when the config name is reserved. | Fix round 2 pins the recorded `home` in the sorted tab environment. Both auto-approval cases verify the settings and the tab use that home after the backend HOME changes and with a different fake server HOME. |
| Copilot on amendment PR #98, output 4. A shallow copy still shares nested values with the backend. | The round 1 test already mutates a top-level key and a nested array, then checks the in-memory and persisted preparation. Round 2 verifies that a shallow copy fails that test and makes the deep-copy requirement explicit in Spec 2.5. |
| Copilot on PR #97, `src/herdr/backend.ts:415`. A valid settings file with weaker permissions passed resume. | Fix round 4 implements revision 10. Dispatch records the settings and hooks digests together before tab creation. Launch and resume verify both digests, and resume refuses a record missing either digest. |
| Minor 1. Ordering assertions accepted a missing first event. | Require both events in the guard trace, fake herdr call log, launch-check tests, isolated scenario and smoke readback before comparing their order. |
| Minor 2. H5 missed bare or quoted adapter keys and comparisons with the literal on the left. | Use the existing TypeScript AST traversal in `source-contract.test.ts`. Check object keys against all adapter names and efforts and examine both operands of equality and inequality. The optional `agy?:` type member is permitted. |
| Minor 3. Missing Radiant root caused a `TypeError` in `agy.test.ts`. | Emit the missing-root setup diagnostic and keep the test compatible with the `5318475` red proof. |
| Minor 4. Smoke config without `herdr` caused a `TypeError`. | Default the missing block to `null`. Verify the config read in isolation. |
| Minor 5. Missing assertions for resume diagnostics, config validation and read-role argv. | Assert file paths in `backend_error`, including missing and invalid settings files. Expand the config matrix, compare agy's full read-role argv and launch Claude and Codex with an actual read role through fake herdr. Add explicit regression comments. |
| Nit 1. `herdr.launch` diagnostics inserted an extra space and misstated the trusted-workspace path rule. | Check the full messages for the top-level object and both path lists. |
| Nit 2. UC-DMZ-01 placed the guard check before digest persistence. | Model guard install, Core callback and registry write, guard check, then tab creation. Regenerate the derived text. |
| Nit 3. The mutation table omitted the late callback case and overstated the original effort flag mutation. | Add the late callback evidence below and clarify that the original argv mutation used null requested effort. Record a separate proof for incorrectly applying a non-null effort. |

## Fix round 1

Codex ran the Build with `gpt-6.2-sol` (round assignment). The baseline
was `8cd29dad129db79edf462bfc65199b9793e4d1f1` and the contract was revision 9
from `docs/97-amend-tc-0006-rev9`. Round usage counters were unavailable.

### Red and green evidence

`A` below is `bun test test/herdr/adapter-launch.test.ts -t <filter>`,
`G` is `bun test test/herdr/agy.test.ts`, and `H` is
`bun test test/radiant/source-contract.test.ts -t 'herdr contains cli branches'`.
Tests used the clean Radiant checkout at the project pin, except for the
explicit missing-root check. The full updated adapter-launch and agy tests
on an archive of `8cd29da` exited 1 with 50 passes and four failures. The
four baseline failures follow below. Coverage additions for already
implemented behavior passed on the clean baseline and used fault injection
to prove the new assertions fail.

The ordering audit covers the herdr tests and runners plus the Core launch
interface check. The older Core lock and project-preparation assertions are
outside the contract's output 4 test scope.

| Change | Red evidence | Green evidence |
| --- | --- | --- |
| Output 4 | `A 'onPreparation stops'` exited 1 on `8cd29da`. Fake herdr received `tab create` (expected false, received true). | Exit 0. No tab creation, Core classification, original hash in memory and on disk, no added key from the rejected patch and no leaked backend-local array change. |
| C1 | `A 'invalid launch.*HOME'` exited 1 on `8cd29da`. Config accepted the override. | Exit 0. Diagnostic names the reserved key. |
| Ordering | With the preparation trace suppressed or the tab call hidden from the test log, the updated tests exited 1 at the presence assertion (received `-1`). The old `-1 < n` predicate accepted the missing first event. A smoke history probe with only a tab event exited 1 on the old expression (expected false, received true). | Both expected events and their order pass on the restored launch and resume tests. The smoke predicate probe exits 0 and the isolated scenario passes. |
| H5 | On archived `8cd29da` with the new test, all six planted cases exited 1. Cases were bare `codex`, bare and quoted `agy`, bare and quoted `high`, and `"codex" === value.plan.harness`. The old scanner passed on the adapter keys and comparison. A token-filter-only edit also missed appended code, so the final test uses a full parse. | `H` exits 0 on clean source. The mutation diagnostics identify the file, line and forbidden key or comparison. The bare effort probe also covers a nested source file. |
| Missing Radiant root | `env -u DEMERZEL_RADIANT_ROOT bun test test/herdr/agy.test.ts` exited 1 on the baseline with a path `TypeError`. | The same command exits 1 with `Set DEMERZEL_RADIANT_ROOT to the clean pinned Radiant checkout.` and no `TypeError`. With the pin, both tests pass. On a `5318475` archive with the updated test and fake-herdr helpers, both fail at `expect(r.outcome.kind).toBe("ready")` (received `"failed"`), exit 1. |
| Missing smoke herdr block | A Bun probe evaluated only the script's config-loading lines against `{"schema":1}`. It exited 1 in `Object.keys(block)` on the baseline. | Same probe exits 0 and returns `{ session: null }`. The smoke runner was never started. |
| Resume, config and read roles | Fault injection produced the expected missing diagnostic, invalid settings acceptance, invalid config acceptance, key quoting and argv assertion failures below. | All updated resume, config and argv cases pass. A changed settings file uses an invalid JSON shape and must be named in `backend_error`, per K4. |
| Config diagnostic nits | `A 'describes the rule'` exited 1 on `8cd29da`. The top-level message read `herdr.launch :` and the trusted-workspace message included the colon rule. The path-prepend case already passed. | All three exact diagnostic assertions pass. |
| UC-DMZ-01 order | A model probe exited 1 on the original flow because the check and install shared one step before persistence. | Probe exits 0 for install < persist < check < tab. The regenerated flow adds two typed steps, including the Core callback. |

### Mutations

Each mutation was undone and the original bytes compared after restoration.
The working copy was based on `8cd29da`. H5 and the synthetic non-null effort
mutations used a temporary archive of that revision. The main fixes were
also tested against the actual baseline before implementation.

| Mutation or fixture | Test / filter | Exit | Key evidence |
| --- | --- | --- | --- |
| Duplicate branch returns after recording the refusal | `A 'onPreparation stops'` | 1 | `tab create` observed |
| Initial preparation aliases the backend object | `A 'onPreparation stops'` | 1 | `"backend-local value"` replaces the first in-memory hash |
| Drop `HOME` from reserved env names | `A 'invalid launch.*HOME'` | 1 | Invalid config was accepted |
| Suppress the preparation trace | `A 'records guard preparation'` | 1 | Preparation index received `-1` |
| Hide the tab call from the ordering fixture | `G -t AC-agy-2` | 1 | Tab index received `-1` |
| Plant forbidden adapter and effort keys or a left-literal comparison | `H`, six mutations | 1 each | Reports the offending key or harness comparison |
| Replace resume's file diagnostic with a generic failure | `A 'resume with (hooks\|settings)'` | 1 | Diagnostic omits the recorded file path |
| Skip settings validation | `A 'resume with settings'` | 1 | Both damaged settings cases resumed with exit 0 |
| Allow cleared guard env names, non-array or relative paths, or control characters | Config matrix with the corresponding filters | 1 each | Invalid config was accepted |
| Remove `JSON.stringify` from an unknown launch-key diagnostic | `A 'invalid launch.*(other\|bad)'` | 1 | Quoted and escaped key text missing |
| Append an extra read-mode argument | `G -t AC-agy-4` | 1 | Full argv contains an extra argument |
| Remove only agy plan mode | `G` | 1 | AC-agy-2 passes. AC-agy-4 fails at the full argv assertion with the mode pair missing. |
| Add mode for read-role Claude and Codex | `A 'launches a read role without mode'` | 1 | Both argv checks see `--mode` |
| Move `onPreparation` after `tab create` | `A 'records guard preparation'` | 1 | Both tab-time readbacks lack the persisted `hooksSha256` |
| Apply a synthetic agy adapter's non-null effort | `A 'preparation follows'` | 1 | Preparation applies `custom` instead of recording `cli agy takes no effort flag`. Restored result exits 0. |

For the restored main fix files, SHA-256 was
`3c902e72ae146fb79086b48dae9f93a17d99573d34c58398a579c68d1297bb44`
for `src/core/commands/dispatch.ts` and
`806449a1cb7b534a40b19b55bc98257a5f1f69758ebc4482df85aafac3c21753`
for `src/herdr/config.ts`. The callback timing and effort proofs restored
`src/herdr/backend.ts` to
`371f8c819ed7a86792de1eaf8384752ed8171c5a73af8c5d161a0213cc5d881a`.

### Final verification

| Command | Exit | Key result |
| --- | --- | --- |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run check` | 0 | `tsc --noEmit`, 246 core tests with git and Bun only, and 537 herdr/CLI/Radiant tests. Zero failures. |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run scenario:herdr` | 1, then 0 | The sandbox could not start the isolated server. The authorized local socket retry used herdr 0.9.5 and passed 33/33 with `ownerSessionsTouched: false` and `sessionDirRemoved: true`. The shim refused all agent starts. |
| `git diff --check 4970434` | 0 | No whitespace errors |
| Contract section 11 frozen-path `git diff --exit-code 4970434 -- ...` | 0 | Empty diff |
| Contract section 11 harness/effort `grep -rnE` in `src/herdr/` | 1 | No matches |
| Contract section 11 private-path `grep -rnE` in `src/` and `test/herdr/fixtures/agy/` | 1 | No matches |
| `bun .github/scripts/architecture-drift.ts 4970434 HEAD` | 0 | `PASS: no mapped-source drift (unmapped change or architecture updated).` This invocation compares committed revisions. |
| `npx --yes likec4@1.61.1 validate docs/architecture` | 0 with cached CLI | `Valid (2 files)`. Standard npm resolution could not reach the registry. The existing local resolver invoked the installed LikeC4 1.61.1. |
| `ARCHITECTURE_SYSTEMS_ROOT=/tmp/tc0006-architecture docs/architecture/tools/text-alternatives.sh --write`, then `--check` | 0, 0 with cached CLI | Clean architecture-systems pin, byte-identical vendored theme, 44/44 contrast rows, seven use cases and 93 typed steps. Generated text matches. |

The frozen-path check used this exact argument list.

```sh
git diff --exit-code 4970434 -- bun.lock package.json tsconfig.json .gitignore .github .radiant.json .demerzel.json src/cli.ts src/cli/args.ts src/cli/text.ts src/core/prepare.ts src/core/registry.ts src/core/lock.ts src/core/project-config.ts src/core/config.ts src/radiant/validators.ts src/radiant/python.ts src/radiant/project.ts src/radiant/units.ts src/radiant/config.ts docs/project/FRAME.md docs/project/ENGINEERING-PROFILE.md docs/project/contracts docs/architecture/tools docs/architecture/theme
```

The fix round remains `HOLD` for the owner-present agy smoke and orchestrator
acceptance. The prior green CI was for the reviewed head. The candidate is an
uncommitted worktree diff and needs integrated CI and committed-head readback.

## Fix round 2

Codex, `gpt-6.2-sol` as assigned in the brief. Baseline `dcd2552`.
After fetching origin, read the two PR #98 Copilot dispositions in the
revision 9 amendment at `4df958fe4973c79986cac93f56644f6badf67c60`.
G4 now records and passes `HOME=<recorded home>` in name order, using the
same value as the settings' `.ssh` deny rule. Spec 2.5 also records that
the initial preparation copy includes nested arrays and objects.

| Test in `test/herdr/adapter-launch.test.ts` | Baseline and restored results | Mutation |
| --- | --- | --- |
| `records guard preparation and pins tab environment`, both auto-approval settings | On `dcd2552`, exit 1 with two failures at `expect(observed.tabHome).toBe(home)`. The fake tab got `server-home` instead of the recorded `home`. With the fix, both cases pass and the recorded and launched pairs match in name order. | Removed only `HOME: home` from the tab environment. Exit 1, both cases again received `server-home`. |
| `onPreparation stops the backend on a repeated key and keeps the first value` | The existing round 1 test passed on `dcd2552`, exit 0. It overwrites `hooksSha256` and appends to `tabEnv` after `prepare`, then asserts the first value and unchanged array in memory and on disk. The restored test passes with the existing `structuredClone`. | Replaced `structuredClone(preparation.data)` with a shallow spread. Exit 1 at `not.toContain("BACKEND_LOCAL=1")`. |

Both mutation files were restored byte for byte. Restored SHA-256 values
were `173c446493ebd47beef240733fca93b1e3c5bf2a60311ce6391c101f15c8f021`
for `src/herdr/backend.ts` and
`3c902e72ae146fb79086b48dae9f93a17d99573d34c58398a579c68d1297bb44`
for `src/core/commands/dispatch.ts`. The final targeted run exited 0
with 3 passing tests and 0 failures.

### Final verification

| Command | Exit | Key result |
| --- | --- | --- |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run check` | 0 | `tsc --noEmit`, 246 core tests with git and Bun only, and 537 herdr/CLI/Radiant tests. Zero failures. |
| `bun run scenario:herdr` | 1 | Requires `DEMERZEL_RADIANT_ROOT` for adapter facts. |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run scenario:herdr` | 1, then 0 | The sandbox could not start the isolated server. The authorized socket retry on herdr 0.9.5 passed 33/33 with `ownerSessionsTouched: false` and `sessionDirRemoved: true`. The agy tab command included the recorded `HOME`, and the scenario shim refused all agent starts. |
| `git diff --check 4970434` | 0 | No whitespace errors. |
| Section 11 frozen-path `git diff --exit-code 4970434 -- ...` | 0 | Empty diff using the exact argument list above. |
| Section 11 harness/effort `grep -rnE` in `src/herdr/` | 1 | No matches. |
| Section 11 private-path `grep -rnE` in `src/` and `test/herdr/fixtures/agy/` | 1 | No matches. |
| `bun .github/scripts/architecture-drift.ts 4970434 HEAD` | 0 | `PASS: no mapped-source drift (unmapped change or architecture updated).` The check covers committed revisions. |

Status remains `HOLD` pending the owner-present agy smoke, integrated CI,
and orchestrator acceptance.

## Fix round 3

Codex, `gpt-6.1-sol`: the orchestrator sent `.radiant/fix3-brief.md` to the
unit 2 Build agent's session, which runs `gpt-6.1-sol`, not to the `gpt-6.2-sol`
session of rounds 1 and 2, so the brief's model line does not hold. On baseline
`949563f16566028f7cdc18ec571a98fe7da25bb0` (PR #97, contract revision 9).
Status remains `HOLD` for the owner-present agy smoke and orchestrator acceptance.

| Copilot thread | Change and evidence |
| --- | --- |
| scenario.ts:1, documented scenario omitted the required Radiant root | README's development block and the scenario header now show `DEMERZEL_RADIANT_ROOT=<radiant-checkout-at-the-pin> bun run scenario:herdr`. The explicit requirement remains; no path is inferred from the map. The missing-variable run below fails with the existing clear instruction. AGENTS.md is outside scope and unchanged. |
| smoke.ts:35, smoke prerequisites and options were undocumented | README and the smoke header list required repository and clean pinned Radiant checkout, all five optional variables named in the brief, the required agy configuration file shape, and the agy-only section 11 command. They describe the read-role repeat and manual count of one. |
| smoke.ts:35, version probes included unselected harnesses and omitted agy | `helpers/smoke-versions.ts` selects herdr and the selected adapters' cli values, deduplicated in selection order. Missing cli facts fail with the harness name before server startup. The runner resolves the list immediately after reading the catalog, then probes and records only that list before starting its server. Four pure tests under test/herdr protect the selection and refusal. |

The one-line `DEMERZEL_SMOKE_REPO` error translation is a separate commit-sized
change for the orchestrator to stage independently: the isolated smoke.ts hunk
changes `defina DEMERZEL_SMOKE_REPO com o path do repositório descartável do smoke`
to `Set DEMERZEL_SMOKE_REPO to the disposable smoke repository path.` Other
Portuguese strings are unchanged. No commit was created by this fix round.

### Red, green and mutation

Before the helper existed, the test file inlined the old unconditional
`["herdr", "claude", "codex"]` selection. `bun test test/herdr/smoke-versions.test.ts`
exited 1 with four assertion failures. In particular, `agy-only smoke probes herdr
and agy only` expected `["herdr", "agy"]` but received `["herdr", "claude", "codex"]`;
`unknown harness fails before version probes` expected a throw naming
`missing-adapter`, but the old behavior did not throw. These were behavior
failures, not missing-import or syntax errors.

After extracting the pure helper and wiring the runner, the same command exited 0:
`4 pass`, `0 fail`. The other tests cover selected codex/claude-code clis and two
synthetic aliases sharing a custom cli. Every test comment names its regression.

Mutation: replaced only `return [...clis];` with
`return [...clis, "claude", "codex"];` in the helper. The same test command exited 1,
with three failures: agy-only selection, mixed selection and shared-cli
deduplication. The missing-fact refusal still passed. The helper was restored
byte for byte; its restored SHA-256 is
`fc9c5d2c5ad267eaac586f5caa0fa12c02d93b9e6cfe6972d815c4ed3754d22f`.
The restored run again exited 0 with `4 pass`, `0 fail`.

### Final verification

| Command | Exit | Key result |
| --- | --- | --- |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run check` | 0 | Strict typecheck, 246 core tests with git/Bun only, 541 herdr/CLI/Radiant tests, zero failures. Includes the four new pure tests. |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run scenario:herdr` | 0 | herdr 0.9.5, 33/33 checks, `ownerSessionsTouched: false`, `sessionDirRemoved: true`; isolated socket-authorized run. |
| `env -u DEMERZEL_RADIANT_ROOT bun run scenario:herdr` | 1, expected | `Set DEMERZEL_RADIANT_ROOT to the clean pinned Radiant checkout.` No TypeError and no server started. |
| `bun run typecheck` | 0 | `tsc --noEmit` |
| `git diff --check 4970434` | 0 | No whitespace errors. |
| Section 11 exact frozen-path `git diff --exit-code 4970434 -- ...`, including `docs/project/contracts` | 1, expected inherited diff | Only TC-0006's contract revision 9 differs, already merged from main. See the separate note below. |
| Same frozen-path list with only `docs/project/contracts` excluded | 0 | All other frozen paths have an empty diff. |
| Section 11 harness/effort `grep -rnE` in `src/herdr/` | 1, expected | No matches. |
| Section 11 private-path `grep -rnE` in `src/` and `test/herdr/fixtures/agy/` | 1, expected | No matches. |
| `bun .github/scripts/architecture-drift.ts 4970434 HEAD` | 0 | `PASS: no mapped-source drift (unmapped change or architecture updated).` Committed revisions only. |

The frozen-path check's contract diff belongs to the revision 9 amendment brought
by the already committed merge of main: `65 insertions`, `14 deletions` relative
to `4970434`. The rest of the exact frozen-path list printed earlier in this
record has an empty diff. `git diff HEAD -- docs/project/contracts AGENTS.md`
is empty: this round changed neither the contract nor AGENTS.md.

The smoke runner was not executed. The version probe change is verified by its
pure helper tests and the strict typecheck; no real harness was started. The
scenario used its own isolated dz-test server outside the socket-restricted
sandbox, with disposable HOME/config, every agent start refused by its shim,
and `ownerSessionsTouched: false`. No session `lab`, owner guard tooling,
Radiant checkout, PR thread, dependency or source file under src/ was changed.

## Fix round 4

Built in Codex on `gpt-6.2-sol`, confirmed by `turn_context.model` in
this session's rollout. Baseline `05729bc`. The owner-approved contract
revision 10 was read from `origin/docs/97-amend-tc-0006-rev10` after fetching
origin. The PR #97 Copilot finding at `src/herdr/backend.ts:415` is listed
in the critique disposition table above.

G2 records the SHA-256 returned by the agy settings writer and the hooks
SHA-256 in a single synchronous preparation patch. K4 validates the shape
and digest from the same settings bytes. G3 runs the check before creating
the tab, and P1 refuses an agy resume without the recorded settings digest.
Spec 2.5 and use cases UC-DMZ-01 and UC-DMZ-06 reflect those checks.

### Red, green and mutations

With only test changes on `05729bc`, the focused
`bun test test/herdr/adapter-launch.test.ts test/herdr/agy-preparation.test.ts`
run exited 1 with 115 passes and six assertion failures. The launch-check
case added next was run alone on the same baseline and exited 1.

| Regression case | Baseline result |
| --- | --- |
| Both auto-approval launch cases | The reopened preparation record lacked `settingsSha256`. |
| Dispatch stopped at `tab create` | The reopened record held the hooks digest and lacked the settings digest. |
| Resume with a valid settings object and an empty deny list | Expected refusal exit 1, received 0. |
| Resume without `settingsSha256` | Expected refusal exit 1, received 0. |
| Unit settings digest mismatch | Expected a failure naming `agy-settings.json`, received `{ ok: true }`. |
| Settings changed after the launch preparation write | Expected refusal exit 1, received 0. |

The existing settings-file removal case passed on the baseline and is
included in the final suite. It checks the refusal, file name and absence
of a prompt. All focused cases passed after the fix (122 pass, 0 fail,
exit 0).

| Mutation on the candidate based on `05729bc` | Exit | Evidence and restore |
| --- | --- | --- |
| Remove the settings digest comparison from `checkGuard` | 1 | Launch, resume and the unit check accepted the changed bytes. Restored `guard.ts` byte for byte, SHA-256 `b8d74b2fcf057f62bd0482442c7ea858e28be7d1cb118d497f11312f677c0396`. |
| Pass only `hooksSha256` to `onPreparation`, keeping both digests for the launch check | 1 | Both successful launch cases and the stopped dispatch failed on the missing persisted digest. Restored `backend.ts` byte for byte, SHA-256 `1ea6be713051a3d57c12af907d2cca69523db5156c7ee3f38d7d849c683e86f1`. |

### Readback

Reopened records from two disposable agy dispatches with fake herdr.
Both settings digests matched fresh SHA-256 computations of the files
named by `preparation.settingsFile`. Both hooks digests matched the copied
hooks file. The successful dispatch's fake herdr observation also read
both digests from disk at `tab create`. Both records held the expected
guard directory, settings path, auto-approval, trusted workspaces, home,
tab environment, write access and null mode.

| Dispatch | Exit and lifecycle | Created and backend IDs | Settings SHA-256 |
| --- | --- | --- | --- |
| Successful | 0, `launched`, request sent | worktree, tab, pane, agent. Workspace `w1`, tab `w1:t1`, pane `w1:p1`. | `085c033f9b73254534d9fa7da05edcfe84af86e05559154a9b710c2de1ae1edb` |
| Stopped by fake herdr at `tab create` | 1, `launch-failed`, request unsent | worktree only. Workspace `w1`, null tab and pane. | `3c662d6c37701ab9adda8e4971a216674346b0b0d6d536d06acd40f4392e3b5b` |

### Final verification

| Command | Exit | Key result |
| --- | --- | --- |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run check` | 0 | Strict typecheck, 246 core tests with Git and Bun only, and 544 herdr/CLI/Radiant tests. Zero failures. |
| `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun run scenario:herdr` | 1, then 0 | The sandboxed server could not start. With local socket access, herdr 0.9.5 passed 33/33, reported `ownerSessionsTouched: false` and `sessionDirRemoved: true`, and refused every agent start. |
| `git diff --check 4970434` | 0 | No whitespace errors. |
| Section 11 exact frozen-path `git diff --exit-code 4970434 -- ...` | 1 | The only diff is the inherited contract amendment detailed below. |
| Same frozen-path command excluding `docs/project/contracts` | 0 | Empty diff. |
| Section 11 harness/effort `grep -rnE` | 1 | No matches. |
| Section 11 private-path `grep -rnE` | 1 | No matches. |
| `bun .github/scripts/architecture-drift.ts 4970434 HEAD` | 0 | `PASS: no mapped-source drift (unmapped change or architecture updated).` This covers committed revisions. |
| `npx --yes likec4@1.61.1 validate docs/architecture` | 1, then 0 | npm registry DNS failed. Retried with the cached 1.61.1 launcher, which reported `Valid (2 files)`. |
| `ARCHITECTURE_SYSTEMS_ROOT=/tmp/tc0006-architecture docs/architecture/tools/text-alternatives.sh --write` | 1, then 0 | The same cached launcher recovered from the registry failure and regenerated the text. |
| `ARCHITECTURE_SYSTEMS_ROOT=/tmp/tc0006-architecture docs/architecture/tools/text-alternatives.sh --check` | 0 | Same cached launcher. Seven use cases and 93 typed steps validated, and generated text matched. |

The exact frozen-path comparison shows only the previously merged revision
9 contract diff from round 3 (65 insertions, 14 deletions).
`git diff --exit-code HEAD -- docs/project/contracts AGENTS.md` exited 0.

Acceptance remains `HOLD` for the owner-present agy smoke and orchestrator
acceptance.

## Smoke - 2026-12-10

Run by the orchestrator with the owner present, per section 11, on the PR
#97 head `bb52631` (contract revision 10), each run on its own `dz-smoke-*`
herdr server. Versions: agy 1.5.27, herdr 0.9.5. Model: `gemini-4-hydrogen-low`,
the light model of the `agy` adapter at the pin `18e9b25`. The
`/tmp/tecbot-agy/shim` shim was checked to exist first, and both runs had
`LC_ALL=C`. `DEMERZEL_SMOKE_CONFIG` held the owner's `herdr.launch.agy`
(`guard_dir` the owner's guard directory, `auto_approve_allowlist: true`,
`path_prepend: ["/tmp/tecbot-agy/shim"]`, `env: {"LC_ALL": "C"}`, the
throwaway repository as the only trusted workspace), since the owner's
`config.json` does not carry the C3 block yet.

```text
DEMERZEL_SMOKE_HARNESSES=agy DEMERZEL_SMOKE_COUNT=1 DEMERZEL_RADIANT_ROOT=<radiant> DEMERZEL_SMOKE_CONFIG=<config.json> DEMERZEL_SMOKE_REPO=<throwaway repository> bun run smoke:herdr
```

| Run | Role | Result |
| --- | --- | --- |
| 1, `2612101439` | `radiant-dev` (`write`) | Exit 0. The short task was delivered (5493 ms) and returned `ok`. The prepared-file task read its own worktree's `prepared/marker.txt` (`read_prepared_file: true`). The long task opened as a tab of the project workspace, and `close` of the working task was refused with `task-working`. Every final `close` exited 0. |
| 2, `2612101440` | `radiant-grill` (`read`) | Exit 0. The launch is correct: delivered (5338 ms), `access: read`, `mode: plan`. No return: agy wrote its plan as an artifact and ended its turn asking, in the conversation, for a reply that approves the plan; `wait` treated that as finished (0/1 returns, and no return for the prepared-file task), and the smoke closed the tasks within about 40 seconds. Issue #100. |
| 3 and 4, `2612101554` and `2612101555` | `radiant-grill` (`read`) | Same as run 2. Pane captures every 3 seconds showed the agy tab ending its turn (herdr status `done`) with "Please reply to approve the plan ... so I can proceed", and no dialog. The smoke closed the tasks before the owner could reply. |
| 5, manual | `radiant-grill` (`read`) | See below: completed end to end with one owner reply. |

Readback of the run 1 record for the short task: `cli: agy`, `access: write`,
`mode: null`, `autoApprove: true`; `tabEnv` holds `HOME` equal to the
recorded home, `LC_ALL=C`, `PATH` with the shim first,
`TECBOT_AGY_AUTO_APPROVE=1` and the other four guard variables empty;
`settingsSha256` equals the SHA-256 of `settingsFile`, and `hooksSha256` is
present. The `PATH` after the shim is the smoke process's own, including
the `node_modules/.bin` entries that `bun run` adds. That is an artifact of
how the smoke is started, not of Demerzel.

The owner's guard log shows the first tool calls of both runs checked by
the guard, all with `bypass: false`: run 1 read and wrote files; run 2 read
files, ran `ls -la .radiant/` and wrote two plan artifacts.

Run 5, manual read role. Since the smoke script closes its tasks as soon
as the agents stop, the orchestrator dispatched one `radiant-grill` task
(`MAN-grill1`, pointer `docs/smoke-short.md`) through the core `dispatch`
on its own isolated `dz-manual-*` herdr server, with the same
`herdr.launch.agy`, and left it open. agy (`--mode plan`,
`gemini-4-hydrogen-low`) wrote its plan and asked for approval in the
conversation. The owner replied `Approve, proceed.` in the tab; agy wrote
`.radiant/reports/MAN-grill1.md`, ran `git status --short` to check, and
ended. Then, through the CLI from the throwaway repository:
`demerzel wait MAN-grill1` gave agent `idle`, report `present`;
`demerzel collect` returned `ok`; `demerzel close` gave `closed`. The
guard log shows six calls, all `bypass: false`, the only command being
the `git status` check. No write approval was asked, unlike probe Q3b.

Human interventions: none in runs 1 to 4, and no sandbox-escape request in
any run. Run 5: one reply in the conversation to approve the plan.

Outcome: both roles meet section 11 end to end. The `write` role needs no
human. The `read` role needs one reply that approves the plan; until that
reply, agy ends its turn and `wait` returns with no report, so the owner
has to look at the tab, reply and wait again. That is recorded as a known
limit of this unit and tracked in #100 (related to #95).

## Acceptance - 2026-12-10

#97 merged into `main` as `d7401ae` on 2026-12-10, with the `architecture`,
`check` (macOS and Ubuntu) and `pr-link` workflows green on its last head
`f279e80` and every review thread resolved. #60 and #76 closed with it.

The owner accepted unit 2, and with it TC-0006, with these limits recorded:

- a `read` role on agy runs in plan mode and needs one reply in the tab
  that approves the plan; until then `wait` returns with no report and
  does not say a reply is pending (#100);
- a request to leave agy's sandbox still needs a human, and the guard does
  not pin a command's `Cwd` to the worktree;
- the four fix rounds were reviewed by the orchestrator and Copilot, not
  by a second independent critic. An `agy-claude` critique was prepared
  but agy's third-party (Claude) quota was out, so the owner merged first;
  the critique runs on `main` in #101;
- an `agy-claude` smoke on 2026-12-10 reached the launch (tab, settings
  digest, `claude-sonnet-5-5-low`, `write` role without plan mode) but no
  tool call, because every tab stopped on agy's third-party quota error;
  `wait` reported those agents as finished with no report, without saying
  they stopped on an error (#104, a different failure from the plan
  approval of #100);
- the owner's `config.json` has no `herdr.launch.agy` yet, so no real
  dispatch routes to agy until it does.

The owner decided on 2026-12-10 that the harness permission policy and the
guard should live in Demerzel and apply to every harness, not only agy.
That work starts with a Frame in #102.
