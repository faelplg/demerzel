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
| agy effort flag added | `R` | 1 | AC-agy-2 launches agy with settings and guard before the tab |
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
