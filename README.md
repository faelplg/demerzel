# Demerzel

Demerzel runs each task as its own coding agent session, in its own branch
and worktree, and tracks it until its report is in. An orchestrator, the agent
session that talks to the human, hands it a task instead of using its harness's
native subagent. Demerzel creates the branch and worktree, starts the agent,
and sends a request that carries only the task's ID and role and pointers to
what it needs. The orchestrator then follows the task with `status` and `wait`
and reads its report with `collect`.

Today the tasks come from the units of a
[Radiant](https://github.com/faelplg/radiant) Task Contract, the agents are
Claude Code, Codex and agy, and each session runs in [herdr](https://herdr.dev).
The core in `src/core/` knows none of Radiant; the Radiant integration in
`src/radiant/` turns a unit into a task, and herdr sits behind Demerzel's own
backend interface.

Demerzel has no judgment. It does not split the work, choose the routing rule,
or accept what a task delivers. It validates and runs what the orchestrator
asked for, and the acceptance stays with the orchestrator and the verifier. It
never merges, pushes, opens a PR, deletes a branch, edits a contract, or
answers a permission prompt.

The [Frame](docs/project/FRAME.md) has the intent and the boundaries, the
[Spec](docs/project/SPEC.md) the behavior, and the
[Plan](docs/project/PLAN.md) what comes next. They are in Portuguese for now
([#40](https://github.com/faelplg/demerzel/issues/40)).

In the Radiant family, Demerzel is the judgment-free executor: it dispatches
the units the orchestrator asks for and reads routing policy and harness facts
from Radiant. See Radiant's
[ADR-0007](https://github.com/faelplg/radiant/blob/main/docs/adrs/ADR-0007-family-boundary.md)
for the family boundary.

## Requirements

- macOS or Linux
- Bun 1.4.2 or newer, and git
- herdr 0.9.0 or newer, with its server running
- The selected CLI harness installed and signed in: Claude Code, Codex or
  Antigravity CLI (`agy`), with the project checkout trusted as needed
- For agy, the user-owned executable `agy-guard.py` and `hooks.json`
- python3 3.9 or newer, for the Radiant validators
- A Radiant checkout at the same commit as the consumer's pin in
  `.radiant.json`

## Setup

```sh
bun install --frozen-lockfile
```

Install the CLI as a symlink in a directory already on PATH. For example,
if `~/.local/bin` exists and is on PATH:

```sh
ln -s <demerzel-checkout>/src/cli.ts ~/.local/bin/demerzel
```

From the consumer project containing `.radiant.json`, run `demerzel doctor`
to check your setup. You can run the executable directly as
`<demerzel-checkout>/src/cli.ts doctor`.

Two user files configure it, both under `$XDG_CONFIG_HOME` (else `~/.config`):

`demerzel/config.json`:

```json
{
  "schema": 1,
  "herdr": {
    "session": "lab",
    "workspace_labels": { "/path/to/main-checkout": "custom-project-label" },
    "launch": { "agy": {
      "guard_dir": "/absolute/path/to/user-guard",
      "trusted_workspaces": ["/absolute/path/to/trusted-project"],
      "auto_approve_allowlist": false,
      "path_prepend": ["/absolute/path/to/compatible-shell-shim"],
      "env": { "LC_ALL": "C" }
    } }
  },
  "radiant": {
    "root": "/absolute/path/to/radiant",
    "branch_prefix": "radiant/"
  }
}
```

`radiant.root` is required to dispatch. `herdr.session` is optional; without
it, herdr uses its default session. Optional `herdr.workspace_labels` maps
main checkout real paths to custom workspace labels. `branch_prefix` defaults
to `radiant/`.

`herdr.launch.agy` is required only for adapters whose `cli` is `agy`.
Demerzel writes session-only settings outside the worktree and installs and
checks the user's own guard before opening the tab. It copies `hooks.json` and
never replaces `agy-guard.py` or the user's allowlist. Auto-approval defaults
to off. The optional environment values appear in argv and the registry;
keep secrets out of them. `HOME`, `PATH` and guard override names are reserved.
Read roles start with exactly `--mode plan`; plan and return-file approvals
can still require a human. Demerzel never answers permission prompts.

`radiant/routing.json` holds the routing rules, in the format of Radiant's
[routing](https://github.com/faelplg/radiant/blob/main/docs/routing.md). A rule
names harness candidates in order and can require `--human-approved`.

The consumer must ignore `.radiant/` in Git, since each unit writes its report
to `.radiant/reports/<unit-id>.md` in its worktree.

A project can declare how a fresh worktree is prepared, such as installing
its dependencies, in `.demerzel.json` at its root:

```json
{
  "schema": 1,
  "prepare": [
    ["bun", "install", "--frozen-lockfile"]
  ]
}
```

Each command is an argv, run with no shell, in the task's worktree, in order,
before the session opens. Demerzel reads the file from the base commit, so it
must be committed there. The output goes to `logs/<id>/prepare.log` in the
project's registry, never to Demerzel's own output. A command that fails,
leaves processes running, or passes the 10 minute limit for the whole
preparation stops the task in `launch-failed`, with the branch and worktree
kept and no agent started. Without the file, nothing is prepared. This
repository's own `.demerzel.json` is the example above.

In the configured herdr session, create one workspace labeled with the main
checkout's directory name before dispatching. Units open as labeled tabs in
that workspace. To use another label, set `herdr.workspace_labels` in the user
configuration, mapping the main checkout's real absolute path to the label.
Missing or ambiguous workspace labels refuse dispatch without effects.

## Commands

```sh
demerzel dispatch <unit-id> [--rule <id>] [--base <ref>] [--human-approved]
demerzel resume <id>
demerzel status [<id>...] [--all]
demerzel units [--contract <path>]
demerzel wait <id>... [--timeout <ms>]
demerzel collect <id>
demerzel close <id> [--discard-worktree]
demerzel doctor
demerzel --version
```

Every command but `--version` takes `--json` and returns an envelope with
`ok`, `command`, `tasks` and `refusal`. `units` also returns `contract`,
`base` and `units`; `demerzel units --help` describes its options.

`doctor` adds a `checks` list. It reports setup gaps and fixes without
changing project, user or herdr state. It exits 1 if a check fails and 0
otherwise. Usage errors exit 2.

A typical run: the orchestrator dispatches the independent units of the
active contract, waits for them, collects each report, and closes each task
after accepting it. `dispatch` reads the contract from the base commit, which
is the current branch unless `--base` names another ref, so the contract must
be committed there.

- `dispatch` checks everything first: the Radiant pin, the unit, its
  dependencies, overlapping `writes`, the routing rule, the herdr server, and
  that the branch and worktree do not exist yet, and the project's
  `.demerzel.json`. Then it creates the branch `<branch_prefix><unit-id>` and
  its worktree from the base, runs the project's preparation there, opens the
  session, starts the harness and sends the request.
- `resume` sends the recorded request after a human cleared a startup prompt
  in the unit's tab. Demerzel reports such a prompt as `blocked` and never
  answers it.
- `status` reads without waiting for any lock. `wait` returns when each task
  has a report or has stopped. `resume`, `collect` and `close` refuse with
  `task-busy` a task whose `dispatch` is still running, for example during
  its preparation.
- `units` lists the whole contract, including units without tasks, with
  dependencies, writes, the prospective `default` rule and each task's
  state. Without `--contract`, it follows the committed `active_contract`
  pointer's unique Markdown link. Paths are relative to the checkout root;
  the map, pointer and contract come from `HEAD`, after the caller's pin
  gate. It matches registry tasks by contract path and unit ID, including
  closed tasks. An undispatched unit is `pending`, or `waiting` until every
  dependency is collected, closed and its branch tip is in `HEAD`.
  It reads without the project lock or registry writes, and needs no herdr
  when none of the units has a task. It exits `1` for pending or waiting
  units or tasks needing attention, `0` otherwise, and `2` for a refusal.
- `collect` returns the report with its sha256 digest, without interpreting
  it.
- `close` closes only the unit's herdr tab and keeps the branch. Only the human
  passes `--discard-worktree`, and the worktree is removed without `--force`.

The tasks of each project live in `$XDG_STATE_HOME/demerzel/` (else
`~/.local/state/demerzel/`), with the worktrees under the same folder. A
worktree of the project sees the same tasks as its main checkout.

## Guarantees

- Refusals have no effect. A refusal exits with code 2 and creates nothing:
  no task, branch, worktree, herdr workspace or harness call. Its message says
  what to do next. The codes are in the [Spec, section 5](docs/project/SPEC.md#5-recusas).
- Exit code 1 means something needs attention: a failed launch, a blocked
  agent, a missing report, or a timeout.
- The request carries only Demerzel's fixed text, the task's ID and role, the
  report path, refs and paths, all checked against fixed formats, never
  contract content or secrets. The launched harness reads the contract and
  sends it to its model provider, as it would in a session opened by hand, so
  choosing a rule is also choosing where the contract goes.
- No downgrade. When no candidate meets the unit's capability, the refusal
  carries `hold: true` instead of picking a weaker model.
- The core in `src/core/` does not know Radiant. Its suite runs with only
  `git` and `bun` on PATH.
- Worktree creation runs no Git hook; `.demerzel.json` is the one place for
  setup. The preparation runs the project's own commands with your
  environment and network.
- No telemetry.

## Not supported yet

- Codex stops at its update prompt on launch
  ([#43](https://github.com/faelplg/demerzel/issues/43)).
- Follow-ups to a running session, and backends other than herdr.
- CLI messages are in Portuguese
  ([#41](https://github.com/faelplg/demerzel/issues/41)).

## Development

```sh
DEMERZEL_RADIANT_ROOT=<radiant-checkout-at-the-pin> bun run check
bun run test:core          # the core suite with only git and bun on PATH
DEMERZEL_RADIANT_ROOT=<radiant-checkout-at-the-pin> bun run scenario:herdr  # isolated real server
```

`bun run check` runs the typecheck, the core suite without python3, and the
herdr backend, CLI and Radiant integration tests. The integration tests need
a clean Radiant checkout at the `radiant_revision` of `.radiant.json` and fail
with what to do when it is missing. CI runs the same check on macOS and Linux.

The manual smoke launches real harnesses and spends model usage, so it stays
outside `check` and requires the owner present. Set `DEMERZEL_SMOKE_REPO` to a
throwaway repository and `DEMERZEL_RADIANT_ROOT` to a clean Radiant checkout at
the project's pin. Optional variables:

- `DEMERZEL_SMOKE_HARNESSES`: comma-separated adapter names, default `codex,claude-code`.
- `DEMERZEL_SMOKE_COUNT`: short launches per harness, default `5`; use `1` for manual agy runs.
- `DEMERZEL_SMOKE_ROLE`: task role, default `radiant-dev`; use `radiant-grill` for a read role.
- `DEMERZEL_SMOKE_CONFIG`: a JSON file whose `herdr` block carries `launch.agy`, required for an agy run.
- `DEMERZEL_SMOKE_WAIT_MS`: wait timeout in milliseconds, default `900000`.
- `DEMERZEL_SMOKE_OUT`: report path, default
  `<throwaway-repository>/.radiant/smoke/<run>-<session>/smoke-report.json`.

The smoke keeps `smoke-report.json` and its sibling `smoke.log`, then removes
its temporary state only if no listed worktree lives inside it. Otherwise it
preserves the state, records its path in `leftovers.registry`, and prints that
path. A failed worktree listing also preserves the state. Both the smoke and
scenario verify the isolated server's process is gone after stopping it, retry
once, and exit nonzero if shutdown
cannot be confirmed. The smoke's `serverStop` report records stop exit codes,
stdout/stderr, surviving session name and PIDs, or an inspection error. The
scenario prints the same result in its final JSON. Configuration is removed
after confirmed shutdown; otherwise its reported path is kept for recovery.

For the agy-only smoke in TC-0006 section 11:

```sh
DEMERZEL_SMOKE_HARNESSES=agy DEMERZEL_SMOKE_COUNT=1 DEMERZEL_RADIANT_ROOT=<radiant> DEMERZEL_SMOKE_CONFIG=<config.json> DEMERZEL_SMOKE_REPO=<throwaway-repository> bun run smoke:herdr
```

Repeat with `DEMERZEL_SMOKE_ROLE=radiant-grill` for the read-role run. Version
probes include herdr and only the selected adapters' cli executables.

This repository is developed under Radiant: [AGENTS.md](AGENTS.md) has the
local rules for agents, and the Task Contracts are in
[docs/project/contracts/](docs/project/contracts/).

## License

[MIT](LICENSE)
