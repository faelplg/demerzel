# Demerzel current architecture

This is the current-state model for [issue #72](https://github.com/faelplg/demerzel/issues/72),
grounded in `src/` at `de1d2eb`. Read it with the [Frame](../project/FRAME.md),
[product Spec](../project/SPEC.md) and [engineering profile](../project/ENGINEERING-PROFILE.md).
The model describes local dispatch mechanics. Acceptance remains with the owner,
orchestrator and verifier. The dashboard in issue #33 is future work.

## Views and text alternatives

[model.c4](model.c4) is canonical. Element IDs are fully qualified paths such as
`demerzel.core.commands`; view IDs and UC IDs stay stable as descriptions evolve.
Every view uses the vendored shared element notation plus the generated
[relationship key](theme/relationship-key.md). The dark preview and review
export render these keys; generated prose also includes them for every view.

| Stable view ID | Purpose | Generated text alternative |
| --- | --- | --- |
| `index` | Context: owner, orchestrator, Demerzel and seven externals | [Context](generated/text-alternatives.md#demerzel-context) |
| `containers` | CLI, Core, herdr backend, Radiant integration and two file stores | [Containers](generated/text-alternatives.md#demerzel-containers) |
| `core_components` | Real Core module responsibilities | [Core components](generated/text-alternatives.md#core-components) |
| `uc_dmz_01` | UC-DMZ-01 - dispatch a unit | [Numbered steps](generated/text-alternatives.md#uc-dmz-01---dispatch-a-unit) |
| `uc_dmz_02` | UC-DMZ-02 - read status and wait for a task | [Numbered steps](generated/text-alternatives.md#uc-dmz-02---read-status-and-wait-for-a-task) |
| `uc_dmz_03` | UC-DMZ-03 - collect a report | [Numbered steps](generated/text-alternatives.md#uc-dmz-03---collect-a-report) |
| `uc_dmz_04` | UC-DMZ-04 - close a task | [Numbered steps](generated/text-alternatives.md#uc-dmz-04---close-a-task) |
| `uc_dmz_05` | UC-DMZ-05 - refuse with no effect | [Numbered steps](generated/text-alternatives.md#uc-dmz-05---refuse-with-no-effect) |
| `uc_dmz_06` | UC-DMZ-06 - resume after a task is blocked | [Numbered steps](generated/text-alternatives.md#uc-dmz-06---resume-after-a-task-is-blocked) |
| `uc_dmz_07` | UC-DMZ-07 - diagnose local setup | [Numbered steps](generated/text-alternatives.md#uc-dmz-07---diagnose-local-setup) |

Use the generated numbered steps as the textual use cases alongside the dynamic
diagrams. Their order comes from JSON `flow`, including typed replies. Cite
UC-DMZ IDs in specs and issues. There is no manually maintained reverse index.

## Building blocks and deployment context

The four requested containers are logical module boundaries in one local Bun
CLI process, not separately deployed services. [CLI composition](../../src/cli/run.ts)
loads config, calls Radiant preflight and composes `HerdrBackend` from the adapter
launch facts for dispatch,
then Core. `units` is a Radiant read-only query; other task commands call Core.
`--version` returns before config or project discovery. Core imports no Radiant
code and can run with a fake backend without Python.

| Model element | Source | Responsibility |
| --- | --- | --- |
| `demerzel.cli` | `src/cli.ts`, `src/cli/` | Arguments, command composition, JSON/text envelopes, exit code |
| `demerzel.radiantIntegration` | `src/radiant/` | Pin gate, committed contract/unit lookup, user routing, capability floor and resolved Task |
| `demerzel.herdrBackend` | `src/herdr/` | Adapter cli and efforts, agy settings and user guard installation, strict CLI JSON, tabs, launch verification, snapshots and prompts |
| `demerzel.core.commands` | `src/core/commands/` | Dispatch, resume, status, wait, collect, close |
| `demerzel.core.observation` | `src/core/commands/common.ts` | TaskView, confined report-file checks, agent mapping and conservative recovery |
| `demerzel.core.task` | `src/core/task.ts`, `types.ts`, `dependency.ts` | Task shape, pointer-only request, writes overlap and dependency completion |
| `demerzel.core.registry` | `src/core/registry.ts`, `project.ts`, `env.ts` | Shared project identity, paths and atomic task JSON |
| `demerzel.core.lock` | `src/core/lock.ts` | Project and per-task OS flock via Bun FFI |
| `demerzel.core.preparation` | `src/core/project-config.ts`, `prepare.ts` | Read `.demerzel.json` from base; execute argv with timeout and group cleanup |
| `demerzel.core.gitOps` | `src/core/git.ts` | Local Git subprocess boundary |
| `demerzel.core.backend` | `src/core/backend.ts`, `tab.ts`, `workspace.ts` | Backend interface and workspace/tab identity helpers |
| `demerzel.core.config` | `src/core/config.ts`, `env.ts` | User schema and path defaults; adapter blocks pass through |

`src/core/index.ts` is the public export barrel; `fake-backend.ts` is test support,
not another runtime container. Core's component view uses an explicitly labelled
container boundary. Demerzel's container view uses the shared dashed
`System boundary (dashed group)` style. All current containers are rectangles;
there is no frontend. A future browser-shaped container must retain kind
`container` with shared notation `Container (web app)`.

External systems have dashed outlines and `External` technology labels:
herdr >=0.9.0, Radiant, git, Claude Code, Antigravity CLI (agy), Codex and the user agy guard hook. Radiant is a pinned local
checkout and validator/catalog source, not a running service. Consumer maps,
contracts and project preparation come from committed Git objects. The user
owns `$XDG_CONFIG_HOME/radiant/routing.json` (fallback `~/.config/radiant/routing.json`),
read by Radiant's validator. herdr starts the selected authenticated local
harness and delivers the fixed pointer-only request; the harness reads the
contract and writes the report. No queue, dashboard service or event-log service
exists in this model.

The registry root is `$XDG_STATE_HOME/demerzel/`, falling back to
`~/.local/state/demerzel/` when XDG is absent, empty or relative. Per-project
identity uses the real main checkout, obtained from Git's common directory:
`projects/<repo>-<12 hex sha256(main-checkout-path)>/`. Main checkout and linked
worktrees see the same `tasks/<id>.json`, `lock`, `locks/<id>.lock`,
`logs/<id>/prepare.log` and `worktrees/<id>/`. Reports are ordinary files at
`<worktree>/.radiant/reports/<id>.md`. Transition history is embedded in each
task record, not an event service. Each task JSON is fsynced then atomically
renamed; multiple-task reads are not an atomic snapshot.

The other datastore is the user-owned schema-1 file
`$XDG_CONFIG_HOME/demerzel/config.json`, fallback `~/.config/demerzel/config.json`
with the same XDG fallback rules. It carries herdr session/workspace-label
settings, `herdr.launch.agy` and Radiant root/branch prefix. No credentials are model inputs.

## Runtime constraints and variants

UC-DMZ-01 shows a confirmed Codex dispatch. Radiant performs its read-only
preflight before Core takes locks. Core checks dependencies, writes, branch,
worktree, agent name and existing workspace before recording a task. It creates
the branch/worktree through Git with hooks suppressed, then runs the committed
preparation before any tab or agent. During nonempty preparation it releases
the project lock while holding the task lock. Failure records `launch-failed`,
keeps created resources and exits 1. The herdr adapter never creates the project
workspace. Missing or ambiguous workspace labels refuse before task creation.
Claude Code opens at the main checkout and enters the prepared worktree through
a hook that prints its path; its cwd, branch and base commit must match.
The catalog supplies adapter `cli` and `efforts` and role `access`. For agy, the
backend writes session settings outside the worktree, installs and checks the
user guard, and records its hooks hash before opening a tab with the configured
environment. Read roles and unknown roles receive exactly `--mode plan`.

UC-DMZ-02 combines two invocations: status, then wait. `status` does not wait for
locks or write records; it probes an existing half-done task lock read-only.
`wait` accepts launched/collected tasks and polls fresh backend state and report
presence, stopping when every task has a report or a stopped agent, or at the
timeout. Exit 0 requires every report present; otherwise it exits 1.

UC-DMZ-03 never contacts herdr. With locks held, collect reads the confined report,
returns content/path/SHA256 and records `collected`; it does not interpret or
accept the report. An absent report exits 1 without collection. Recollection
records whether the digest changed.

UC-DMZ-04 closes only the unit's owned tab after refusing a working agent or a
foreign-agent label candidate. It preserves neighboring tabs and the branch.
An absent tab needs no close call; `tab_not_found` is also success. Closing the
last tab may cause herdr to remove the empty workspace. Human-only
`--discard-worktree` optionally asks Git to remove the worktree without force;
a refusal preserves it and exits 1. A closed task can retry a pending discard.

UC-DMZ-05 shows pin mismatch before Core dispatch: exit 2, refusal plus next
action, no task, branch, worktree, workspace, tab or harness effect. Other
refusals follow the same no-effect contract. Lock files and empty registry
directories are bookkeeping, not successful dispatch resources. Planned recovery
is published only after refusals pass; it never relaunches or resends by itself.

UC-DMZ-06 requires `launched` and `request_sent: false` after the human clears
startup in the tab. Still blocked exits 1 without verification or send. Immediately
before sending, the adapter uses the recorded `cli`: it verifies Claude Code's
launch identity or agy's guard files and hooks hash. Codex succeeds without a
call. Legacy records use the presence of `worktreeName` for the Claude check. Mismatch records `launch-failed`; a pre-effect
backend failure refuses. The stored initial request is sent once, with
`request_sent: unknown` recorded first. True or unknown already recorded refuses
another resume; uncertain delivery requires human inspection.

UC-DMZ-07 covers `doctor` in [Spec 0.23](../project/SPEC.md) for
[faelplg/demerzel#79](https://github.com/faelplg/demerzel/issues/79).
An invalid `herdr.launch` block refuses before probes. Otherwise, the CLI
checks local prerequisites, probes the configured herdr session and
resolves the workspace label from its snapshot. Doctor queries
`python3 --version` from `/` through `src/radiant/python.ts`. The Radiant
integration reuses the pin gate and compares commits through Git on a
revision mismatch.
The CLI reads the two harnesses' login status and main checkout trust and
reports the resulting states. It never opens a task, takes a project lock
or writes to the registry.

## Dashboard state provenance

Read `demerzel status --json` through [CLI render](../../src/cli/run.ts),
[status/observe](../../src/core/commands/status.ts) and
[TaskView construction](../../src/core/commands/common.ts). These are separate
fields in `tasks[]`, not one combined state. `ok: true` can accompany exit 1;
a refusal exits 2 with `ok: false`, empty tasks and `refusal`.

| Field and values | Current source and meaning |
| --- | --- |
| `lifecycle: recorded` | Persisted `TaskRecord.lifecycle`: resolved decision recorded before effects |
| `lifecycle: launching` | Persisted before branch/worktree creation, including preparation in progress |
| `lifecycle: launch-failed` | Persisted failed launch/preparation or failed resume postcondition; inspect `created`, preparation and history |
| `lifecycle: launched` | Agent started; initial `request_sent` can be true, false or unknown |
| `lifecycle: collected` | Core collect recorded report digest and timestamp |
| `lifecycle: closed` | Core close recorded closure; branch retained |
| `agent: working` | Fresh herdr snapshot agent status working |
| `agent: blocked` | Fresh snapshot blocked, including a prompt the human must answer |
| `agent: idle` | Snapshot idle or done, mapped by `agentState()` |
| `agent: unknown` | Backend snapshot status unknown or unrecognized status normalized by `HerdrBackend`; post-effect error views can also force unknown |
| `agent: lost` | Agent name absent, or its pane absent from the normalized snapshot tabs |
| `agent: null` | Lifecycle outside launched/collected, or a view without a snapshot (collect/close); not an alias for unknown |
| `report: present` | `reportFile()` finds a regular file whose resolved path remains inside the worktree |
| `report: absent` | No valid confined report file for a launched/collected task |
| `report: null` | Lifecycle outside launched/collected; also possible on task command views after transitions |

The six lifecycle values, five non-null agent values and report values are typed
in [src/core/types.ts](../../src/core/types.ts); nullability belongs to TaskView.
Snapshot availability is required by status: a probe/transport/invalid snapshot
failure produces a backend refusal, not fabricated `agent: unknown` rows.
Report presence is independent of agent activity: a working agent may already
have written a report. `status` normally hides closed tasks; `--all` includes them.
`interrupted: true` means recorded/launching with a free task lock after reread,
not a separately persisted lifecycle. `units` adds pending/waiting for units
without a task; those are not agent states.

## Regeneration, validation and review

Requirements: Bun, Node >=22, Python >=3.9, Git and a clean architecture-systems
checkout at the manifest pin. No global install or dependency-manifest changes.
From the repository root:

```sh
export ARCHITECTURE_SYSTEMS_ROOT=/path/to/clean/architecture-systems-at-pin
bun docs/architecture/tools/verify-theme.ts
npx likec4@1.61.1 validate docs/architecture
docs/architecture/tools/text-alternatives.sh --write
docs/architecture/tools/text-alternatives.sh --check
npx likec4@1.61.1 export json --pretty --skip-layout
.github/tests/architecture-drift.test.sh
.github/tests/architecture-theme.test.sh
DEMERZEL_RADIANT_ROOT=/path/to/clean/radiant-at-pin bun run check
```

The pin and byte verification run before upstream tools execute. The text check
also checks seven flow IDs, every dynamic step kind, legends, external cues and
the system boundary. It compares regenerated text in a temporary directory;
unchanged input makes `--write` a byte-for-byte no-op. The root project config
excludes dependencies, `.claude/`, `.radiant/` and `.git/`. The empty theme and
workspace projects are uniquely named; the default root `likec4.json` output is ignored; only `demerzel-current` has published
views. The app config selects the product for preview.

Export opaque dark PNGs with element notation and an appended relationship key,
plus a local HTML review page with text alternatives:

```sh
ARCHITECTURE_SYSTEMS_ROOT=/path/to/clean/architecture-systems-at-pin \
  npx --yes --package=likec4@1.61.1 -c \
  'node docs/architecture/tools/export-png.mjs /tmp/demerzel-review'
```

Use LikeC4's matching cached Playwright Chromium headless shell. When absent,
install it locally with `npx playwright@1.64.1 install chromium-headless-shell`.
Raw `npx likec4@1.61.1 export png docs/architecture --project demerzel-current
--dark --notation --notation-text full` is intermediate: it has a transparent
canvas and does not append the relationship key. Open `review.html` from the
review export beside the generated text. For an interactive local preview:
`npx likec4@1.61.1 start --listen 127.0.0.1`.

The [consumption ADR](adr-0001-theme-consumption.md) records the mechanism and
upstream decisions. `.github/workflows/architecture-drift.yml` adds a separate
PR job; the existing check workflow and `bun run check` contract are unchanged.
Mapped source requires a same-PR architecture change unless a commit in that PR
has the documented reasoned skip trailer (see root AGENTS.md). The skip is
PR-wide: one valid `Architecture-Drift: skip - <reason>` trailer on any commit
exempts every mapped change in the PR, including changes made by other commits.
Use it only when no commit in the PR affects the architecture. The drift step
runs the base branch's copy of `.github/scripts/architecture-drift.ts`, so a PR
cannot weaken its own gate; the head copy is used only while the base does not
contain the script yet. The workflow also refuses a manifest pin that is not a
40-character lowercase hex commit SHA before checking out the standard.

## Risks and acceptance limits

Automated validation proves model syntax, typed flows, shared palette provenance,
contrast and text freshness. It does not approve visual routing. Cdo must review
all real dark views with legend and alternative visible, checking labels against
lines/elements and arrow endpoints (AC8). Rafael must then approve screenshots
before merging (AC9). These human gates remain pending; no local script, report,
or screenshot asserts their approval. The #33 citation outcome and later agent
probe are measured after this model merges.
