<!-- Generated from LikeC4 JSON. Do not edit. -->

# Demerzel context

Current local actors and external dependencies. Read README.md and generated/text-alternatives.md with this view.

## Elements

- `owner` (person, shape person): Owner. Human who decides scope, acceptance, startup permissions and worktree discard.
- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel` (system, shape rectangle): Demerzel. Local dispatch mechanics. Four module boundaries in one Bun CLI process, not independent services. Technology: Bun / TypeScript.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.
- `radiant` (external-system, shape rectangle): Radiant. Pinned checkout supplies validators, capability catalog, adapter cli and efforts and role access; consumer Git holds contracts. User routing.json is read by its validator. Technology: External / Python >=3.9.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.
- `claudeCode` (external-system, shape rectangle): Claude Code. Signed-in local harness launched by herdr. Enters the prepared worktree through a printing hook. Technology: External / CLI harness.
- `codex` (external-system, shape rectangle): Codex. Signed-in local harness launched in the prepared worktree by herdr. Startup update check disabled per launch. Technology: External / CLI harness.
- `agy` (external-system, shape rectangle): Antigravity CLI (agy). Local CLI harness; read roles start with --mode plan and session-only settings. Technology: External / CLI harness.
- `agyGuard` (external-system, shape rectangle): User agy guard hook. User-owned agy-guard.py and hooks.json; decides tool calls, never replaced by Demerzel. Technology: External / local hook.

## Relationships

- `owner` → `demerzel` [sync, solid, normal]: invokes commands and explicit human flags
- `orchestrator` → `demerzel` [sync, solid, normal]: dispatches, observes, collects and closes
- `owner` → `herdr` [sync, solid, normal]: clears startup prompts in the unit tab
- `demerzel` → `herdr` [sync, solid, normal]: probes, snapshots, creates tabs, starts and prompts agents, closes tabs
- `demerzel` → `radiant` [sync, solid, normal]: runs read-only validators and reads adapter catalog
- `demerzel` → `git` [sync, solid, normal]: reads committed inputs and manages worktrees
- `demerzel` → `claudeCode` [sync, solid, normal]: reads login status and main checkout trust for doctor
- `herdr` → `claudeCode` [async, dotted, open]: starts harness and delivers pointer-only request
- `claudeCode` → `demerzel` [data-flow, dashed, crow]: writes return report in task worktree
- `demerzel` → `codex` [sync, solid, normal]: reads login status and main checkout trust for doctor
- `herdr` → `codex` [async, dotted, open]: starts harness and delivers pointer-only request
- `codex` → `demerzel` [data-flow, dashed, crow]: writes return report in task worktree
- `herdr` → `agy` [async, dotted, open]: starts harness and delivers pointer-only request
- `agy` → `demerzel` [data-flow, dashed, crow]: writes return report in task worktree
- `demerzel` → `agyGuard` [sync, solid, normal]: copies hooks.json into the worktree and writes its flag file
- `agy` → `agyGuard` [sync, solid, normal]: asks before every tool call

## Legend

- Person - human actor (shape person, kind person)
- External system (dashed outline) (shape rectangle, kind external-system)
- System of interest (shape rectangle, kind system)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# Demerzel containers

Module boundaries in one CLI process; registry and user configuration are local files. No queue or event service.

## Elements

- `owner` (person, shape person): Owner. Human who decides scope, acceptance, startup permissions and worktree discard.
- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel` (system, shape rectangle): Demerzel. Local dispatch mechanics. Four module boundaries in one Bun CLI process, not independent services. Parent boundary: dashed, fill opacity 15%. Technology: Bun / TypeScript.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.radiantIntegration` (container, shape rectangle): Radiant integration. src/radiant/: dispatch preflight, read-only units query and doctor Python version and pin diagnostics. Uses committed contracts, pin gate and user routing; catalog includes adapter cli and efforts and role access. Technology: TypeScript / Python validators.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `radiant` (external-system, shape rectangle): Radiant. Pinned checkout supplies validators, capability catalog, adapter cli and efforts and role access; consumer Git holds contracts. User routing.json is read by its validator. Technology: External / Python >=3.9.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `demerzel.userConfig` (datastore, shape storage): User configuration file. $XDG_CONFIG_HOME/demerzel/config.json or ~/.config/demerzel/config.json. User-owned schema 1, herdr including herdr.launch, and radiant blocks. Technology: Local JSON.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.
- `claudeCode` (external-system, shape rectangle): Claude Code. Signed-in local harness launched by herdr. Enters the prepared worktree through a printing hook. Technology: External / CLI harness.
- `codex` (external-system, shape rectangle): Codex. Signed-in local harness launched in the prepared worktree by herdr. Startup update check disabled per launch. Technology: External / CLI harness.
- `agy` (external-system, shape rectangle): Antigravity CLI (agy). Local CLI harness; read roles start with --mode plan and session-only settings. Technology: External / CLI harness.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `agyGuard` (external-system, shape rectangle): User agy guard hook. User-owned agy-guard.py and hooks.json; decides tool calls, never replaced by Demerzel. Technology: External / local hook.

## Relationships

- `owner` → `demerzel.cli` [sync, solid, normal]: invokes commands and explicit human flags
- `orchestrator` → `demerzel.cli` [sync, solid, normal]: dispatches, observes, collects and closes
- `demerzel.cli` → `demerzel.core` [sync, solid, normal]: invokes task commands
- `demerzel.cli` → `demerzel.herdrBackend` [sync, solid, normal]: composes HerdrBackend from herdr config and adapter launch facts
- `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: calls Backend interface
- `demerzel.cli` → `demerzel.radiantIntegration` [sync, solid, normal]: prepares dispatch, lists units, or checks Python and the pin for doctor
- `demerzel.radiantIntegration` → `demerzel.core` [sync, solid, normal]: uses registry observation and Git helpers for units
- `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: reads records and reports; atomically records transitions
- `demerzel.cli` → `demerzel.userConfig` [data-flow, dashed, crow]: loads user configuration
- `demerzel.core` → `demerzel.userConfig` [data-flow, dashed, crow]: loads schema and adapter blocks
- `owner` → `herdr` [sync, solid, normal]: clears startup prompts in the unit tab
- `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: probes, snapshots, creates tabs, starts and prompts agents, closes tabs
- `demerzel.radiantIntegration` → `radiant` [sync, solid, normal]: runs read-only validators and reads adapter catalog
- `demerzel.core` → `git` [sync, solid, normal]: resolves project, validates refs and manages worktrees
- `demerzel.herdrBackend` → `git` [sync, solid, normal]: checks Claude Code launch identity
- `demerzel.radiantIntegration` → `git` [sync, solid, normal]: reads base map, contract and report-ignore rule
- `demerzel.cli` → `claudeCode` [sync, solid, normal]: reads login status and main checkout trust for doctor
- `herdr` → `claudeCode` [async, dotted, open]: starts harness and delivers pointer-only request
- `claudeCode` → `demerzel.registryStore` [data-flow, dashed, crow]: writes return report in task worktree
- `demerzel.cli` → `codex` [sync, solid, normal]: reads login status and main checkout trust for doctor
- `herdr` → `codex` [async, dotted, open]: starts harness and delivers pointer-only request
- `codex` → `demerzel.registryStore` [data-flow, dashed, crow]: writes return report in task worktree
- `herdr` → `agy` [async, dotted, open]: starts harness and delivers pointer-only request
- `agy` → `demerzel.registryStore` [data-flow, dashed, crow]: writes return report in task worktree
- `demerzel.herdrBackend` → `agyGuard` [sync, solid, normal]: copies hooks.json into the worktree and writes its flag file
- `agy` → `agyGuard` [sync, solid, normal]: asks before every tool call

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- System boundary (dashed group) (shape rectangle, dashed group, fill opacity 15%)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# Core components

Real src/core modules. Core is a parent container boundary with visible components, not another system boundary.

## Elements

- `demerzel` (system, shape rectangle): Demerzel. Local dispatch mechanics. Four module boundaries in one Bun CLI process, not independent services. Parent boundary: dashed, fill opacity 15%. Technology: Bun / TypeScript.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Parent boundary: dashed, fill opacity 15%. Technology: TypeScript / Bun FFI.
- `demerzel.core.commands` (component, shape component): Task commands. commands/dispatch.ts, resume.ts, status.ts, wait.ts, collect.ts, close.ts: lifecycle operations.
- `demerzel.core.observation` (component, shape component): Observation and recovery. commands/common.ts: TaskView, report checks, agent mapping and deferred recovery publication.
- `demerzel.core.task` (component, shape component): Task validation and request. task.ts; types.ts; dependency.ts: validate resolved tasks, writes, dependencies and fixed pointer-only requests.
- `demerzel.core.lock` (component, shape component): Project and task locks. lock.ts: libc flock via bun:ffi. Project decisions serialized; task lock spans dispatch preparation.
- `demerzel.core.preparation` (component, shape component): Project preparation. project-config.ts; prepare.ts: committed argv commands, bounded process groups and identity checks.
- `demerzel.core.registry` (component, shape component): Registry I/O. registry.ts; project.ts; env.ts: project identity, atomic task JSON and registry paths.
- `demerzel.core.backend` (component, shape component): Backend contract and identity. backend.ts; tab.ts; workspace.ts: Backend interface, project workspace lookup and scoped tab ownership.
- `demerzel.core.config` (component, shape component): User configuration. config.ts; env.ts: validate schema and pass adapter-owned configuration blocks through.
- `demerzel.core.gitOps` (component, shape component): Git operations. git.ts: Git subprocesses for base objects, branch, worktree and ancestry checks.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `demerzel.userConfig` (datastore, shape storage): User configuration file. $XDG_CONFIG_HOME/demerzel/config.json or ~/.config/demerzel/config.json. User-owned schema 1, herdr including herdr.launch, and radiant blocks. Technology: Local JSON.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.

## Relationships

- `demerzel.core.commands` → `demerzel.core.observation` [sync, solid, normal]: builds views and plans recovery
- `demerzel.core.commands` → `demerzel.core.task` [sync, solid, normal]: validates task, request and dependencies
- `demerzel.core.commands` → `demerzel.core.registry` [sync, solid, normal]: reads and records tasks
- `demerzel.core.commands` → `demerzel.core.lock` [sync, solid, normal]: takes project and task locks
- `demerzel.core.commands` → `demerzel.core.preparation` [sync, solid, normal]: reads committed preparation and runs argv
- `demerzel.core.commands` → `demerzel.core.gitOps` [sync, solid, normal]: creates worktree and preserves branch
- `demerzel.core.commands` → `demerzel.core.backend` [sync, solid, normal]: calls Backend interface
- `demerzel.core.observation` → `demerzel.core.registry` [sync, solid, normal]: reads records; publishes recovery only after refusals
- `demerzel.core.observation` → `demerzel.core.backend` [sync, solid, normal]: reconciles snapshot and tab identity
- `demerzel.core.observation` → `demerzel.core.config` [sync, solid, normal]: opens project configuration
- `demerzel.core.preparation` → `demerzel.core.gitOps` [sync, solid, normal]: reads base config and checks identity
- `demerzel.core.backend` → `demerzel.herdrBackend` [sync, solid, normal]: implemented by HerdrBackend
- `demerzel.core.registry` → `demerzel.registryStore` [data-flow, dashed, crow]: atomic JSON, log and worktree paths
- `demerzel.core.config` → `demerzel.userConfig` [data-flow, dashed, crow]: reads schema 1
- `demerzel.core.gitOps` → `git` [sync, solid, normal]: runs Git argv
- `demerzel.herdrBackend` → `git` [sync, solid, normal]: checks Claude Code launch identity

## Legend

- Component (shape component, kind component)
- Container (shape rectangle, kind container)
- Container boundary (Core modules) (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- System boundary (dashed group) (shape rectangle, dashed group, fill opacity 15%)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-01 - dispatch a unit

Successful Codex example; Claude Code uses the same prepared worktree through its printing hook.

## Elements

- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.radiantIntegration` (container, shape rectangle): Radiant integration. src/radiant/: dispatch preflight, read-only units query and doctor Python version and pin diagnostics. Uses committed contracts, pin gate and user routing; catalog includes adapter cli and efforts and role access. Technology: TypeScript / Python validators.
- `radiant` (external-system, shape rectangle): Radiant. Pinned checkout supplies validators, capability catalog, adapter cli and efforts and role access; consumer Git holds contracts. User routing.json is read by its validator. Technology: External / Python >=3.9.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `agyGuard` (external-system, shape rectangle): User agy guard hook. User-owned agy-guard.py and hooks.json; decides tool calls, never replaced by Demerzel. Technology: External / local hook.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.
- `codex` (external-system, shape rectangle): Codex. Signed-in local harness launched in the prepared worktree by herdr. Startup update check disabled per launch. Technology: External / CLI harness.

## Numbered steps

1. `orchestrator` → `demerzel.cli` [sync, solid, normal]: dispatch unit ID and chosen rule
2. `demerzel.cli` → `demerzel.radiantIntegration` [sync, solid, normal]: prepareDispatch: validate and resolve unit
3. `demerzel.radiantIntegration` → `radiant` [sync, solid, normal]: pin gate on caller checkout
4. `radiant` → `demerzel.radiantIntegration` [data-flow, dashed, crow]: validated pin
5. `demerzel.radiantIntegration` → `git` [sync, solid, normal]: resolve base; read committed base map and contract
6. `demerzel.radiantIntegration` → `radiant` [sync, solid, normal]: units of committed contract, routing and catalog with cli, efforts and role access
7. `radiant` → `demerzel.radiantIntegration` [data-flow, dashed, crow]: validated unit, rule and catalog
8. `demerzel.radiantIntegration` → `git` [sync, solid, normal]: check report ignore
9. `demerzel.radiantIntegration` → `demerzel.cli` [data-flow, dashed, crow]: resolved Task and provenance
10. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: dispatch resolved Task
11. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: probe, snapshot and resolve existing workspace
12. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: after refusals: record decision then launching under locks
13. `demerzel.core` → `git` [sync, solid, normal]: create branch and worktree at validated base
14. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: when preparation is configured: record prepare-started, release project lock
15. `demerzel.core` → `git` [sync, solid, normal]: when preparation is configured: after committed argv runs in worktree under task lock, check branch and HEAD identity
16. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: when preparation is configured: retake project lock, record results and prepared
17. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: launch, record resources and send request
18. `demerzel.herdrBackend` → `agyGuard` [sync, solid, normal]: when the cli is agy: write agy settings and install the user guard
19. `demerzel.herdrBackend` → `demerzel.core` [sync, solid, normal]: when the cli is agy: report hooks and settings SHA-256 through one onPreparation call
20. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: when the cli is agy: persist both SHA-256 digests before returning from onPreparation
21. `demerzel.herdrBackend` → `agyGuard` [sync, solid, normal]: when the cli is agy: check the user guard and both SHA-256 digests
22. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: when the cli is agy: create unit tab with configured env and start agy with --settings, read role mode and --model
23. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: otherwise: create unit tab and start Codex; prompt until working or blocked
24. `herdr` → `codex` [async, dotted, open]: start harness and deliver pointer-only request
25. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: confirmed resource IDs and prompt outcome
26. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: record launched and request_sent
27. `demerzel.core` → `demerzel.cli` [data-flow, dashed, crow]: TaskView and exit 0 for confirmed success
28. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: JSON envelope or short text

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-02 - read status and wait for a task

status reads without waiting for locks or writing; wait polls launched or collected tasks until every task settles or timeout.

## Elements

- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.

## Numbered steps

1. `orchestrator` → `demerzel.cli` [sync, solid, normal]: status IDs --json, then wait IDs --timeout ms
2. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: status or wait
3. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: read task records; status probes existing half-done task locks
4. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: probe and fresh snapshot on each wait cycle
5. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: status --json and api snapshot
6. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: validated agents, tabs and panes
7. `demerzel.herdrBackend` → `demerzel.core` [data-flow, dashed, crow]: normalized snapshot
8. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: check regular return file inside worktree
9. `demerzel.core` → `demerzel.cli` [data-flow, dashed, crow]: independent lifecycle, agent, report; exit 0 or 1
10. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: status or settled wait / timeout envelope

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-03 - collect a report

No backend call and no acceptance judgment. Recollection returns current content and digest_changed.

## Elements

- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.

## Numbered steps

1. `orchestrator` → `demerzel.cli` [sync, solid, normal]: collect task ID
2. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: collect under project and task locks
3. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: read launched or collected record and confined return file
4. `demerzel.registryStore` → `demerzel.core` [data-flow, dashed, crow]: report content when present
5. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: record collected with SHA256 digest and timestamp
6. `demerzel.core` → `demerzel.cli` [data-flow, dashed, crow]: content, path, digest, digest_changed; agent null
7. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: exit 0 report for readback and acceptance

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-04 - close a task

Owned non-working tab example, without discard. Branch and worktree retained. Only a human requests optional worktree removal.

## Elements

- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.

## Numbered steps

1. `orchestrator` → `demerzel.cli` [sync, solid, normal]: close task ID
2. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: close under project and task locks
3. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: read record and plan recovery
4. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: probe and snapshot; refuse working or foreign tab
5. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: read current snapshot
6. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: tab and agent ownership
7. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: close only owned unit tab if present
8. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: tab close ID
9. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: close confirmation or tab_not_found
10. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: record closed, tab ID and last-tab boolean
11. `demerzel.core` → `demerzel.cli` [data-flow, dashed, crow]: closed TaskView; no branch deletion
12. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: exit 0; branch and worktree retained

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-05 - refuse with no effect

Concrete integration pin mismatch: exit 2 before core dispatch. No task, branch, worktree, tab, workspace or harness call created.

## Elements

- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.radiantIntegration` (container, shape rectangle): Radiant integration. src/radiant/: dispatch preflight, read-only units query and doctor Python version and pin diagnostics. Uses committed contracts, pin gate and user routing; catalog includes adapter cli and efforts and role access. Technology: TypeScript / Python validators.
- `radiant` (external-system, shape rectangle): Radiant. Pinned checkout supplies validators, capability catalog, adapter cli and efforts and role access; consumer Git holds contracts. User routing.json is read by its validator. Technology: External / Python >=3.9.

## Numbered steps

1. `orchestrator` → `demerzel.cli` [sync, solid, normal]: dispatch unit ID
2. `demerzel.cli` → `demerzel.radiantIntegration` [sync, solid, normal]: prepareDispatch
3. `demerzel.radiantIntegration` → `radiant` [sync, solid, normal]: check_project.py on caller checkout
4. `radiant` → `demerzel.radiantIntegration` [data-flow, dashed, crow]: HOLD pin mismatch; no effect
5. `demerzel.radiantIntegration` → `demerzel.cli` [data-flow, dashed, crow]: refusal pin-mismatch and next action
6. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: exit 2, ok false, tasks empty

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-06 - resume after a task is blocked

Human clears startup first. Requires launched and request_sent false; unknown is refused. No new session or rebuilt request.

## Elements

- `owner` (person, shape person): Owner. Human who decides scope, acceptance, startup permissions and worktree discard.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.
- `orchestrator` (person, shape person): Orchestrator. Main agent session with the owner; invokes the CLI and accepts work.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.registryStore` (datastore, shape storage): Per-project registry. $XDG_STATE_HOME/demerzel/ or ~/.local/state/demerzel/: projects/<repo>-<path-hash>/tasks, locks, logs and worktrees. Return reports live in task worktrees. Technology: Local JSON and filesystem.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `agyGuard` (external-system, shape rectangle): User agy guard hook. User-owned agy-guard.py and hooks.json; decides tool calls, never replaced by Demerzel. Technology: External / local hook.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.
- `claudeCode` (external-system, shape rectangle): Claude Code. Signed-in local harness launched by herdr. Enters the prepared worktree through a printing hook. Technology: External / CLI harness.

## Numbered steps

1. `owner` → `herdr` [sync, solid, normal]: clear startup prompt directly in unit tab
2. `orchestrator` → `demerzel.cli` [sync, solid, normal]: resume task ID
3. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: resume under project and task locks
4. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: read stored request
5. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: probe, snapshot and verify recorded cli: Claude Code identity or agy guard files before send
6. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: read agent state and Claude Code foreground cwd
7. `demerzel.herdrBackend` → `agyGuard` [sync, solid, normal]: when recorded cli is agy: check guard files and recorded hooks and settings SHA-256
8. `demerzel.herdrBackend` → `git` [sync, solid, normal]: Claude Code only: verify branch and worktree HEAD at base
9. `demerzel.herdrBackend` → `demerzel.core` [data-flow, dashed, crow]: not blocked and launch identity verified
10. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: record send-started
11. `demerzel.core` → `demerzel.herdrBackend` [sync, solid, normal]: send stored request
12. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: agent prompt until working or blocked
13. `herdr` → `claudeCode` [async, dotted, open]: deliver initial pointer-only request
14. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: confirmed prompt outcome
15. `demerzel.core` → `demerzel.registryStore` [data-flow, dashed, crow]: record send outcome
16. `demerzel.core` → `demerzel.cli` [data-flow, dashed, crow]: TaskView with send outcome
17. `demerzel.cli` → `orchestrator` [data-flow, dashed, crow]: exit 0 confirmed, or 1 blocked or uncertain

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).

# UC-DMZ-07 - diagnose local setup

Doctor reports check status and fixes. Invalid herdr.launch refuses before probes. No registry access, project lock or change to herdr state.

## Elements

- `owner` (person, shape person): Owner. Human who decides scope, acceptance, startup permissions and worktree discard.
- `demerzel.cli` (container, shape rectangle): CLI. src/cli.ts; src/cli/: parse arguments, compose adapters, render text or JSON and exit 0, 1 or 2. Technology: Bun / TypeScript.
- `demerzel.radiantIntegration` (container, shape rectangle): Radiant integration. src/radiant/: dispatch preflight, read-only units query and doctor Python version and pin diagnostics. Uses committed contracts, pin gate and user routing; catalog includes adapter cli and efforts and role access. Technology: TypeScript / Python validators.
- `demerzel.userConfig` (datastore, shape storage): User configuration file. $XDG_CONFIG_HOME/demerzel/config.json or ~/.config/demerzel/config.json. User-owned schema 1, herdr including herdr.launch, and radiant blocks. Technology: Local JSON.
- `demerzel.core` (container, shape rectangle): Core. src/core/: resolved tasks, registry, locks, worktrees, preparation and supervision. No Radiant imports. Technology: TypeScript / Bun FFI.
- `demerzel.herdrBackend` (container, shape rectangle): herdr backend. src/herdr/: implements Core Backend from adapter launch facts; prepares agy settings and installs the user guard; validated herdr CLI JSON; never creates a project workspace. Technology: TypeScript / subprocess argv.
- `herdr` (external-system, shape rectangle): herdr. Local session backend, version 0.9.0 or newer. Existing project workspace; unit tabs, panes and agents. Technology: External / herdr >=0.9.0.
- `radiant` (external-system, shape rectangle): Radiant. Pinned checkout supplies validators, capability catalog, adapter cli and efforts and role access; consumer Git holds contracts. User routing.json is read by its validator. Technology: External / Python >=3.9.
- `git` (external-system, shape rectangle): git. Local Git executable and consumer repository: committed maps, contracts, refs, branches and worktrees. Technology: External / Git.
- `claudeCode` (external-system, shape rectangle): Claude Code. Signed-in local harness launched by herdr. Enters the prepared worktree through a printing hook. Technology: External / CLI harness.
- `codex` (external-system, shape rectangle): Codex. Signed-in local harness launched in the prepared worktree by herdr. Startup update check disabled per launch. Technology: External / CLI harness.

## Numbered steps

1. `owner` → `demerzel.cli` [sync, solid, normal]: doctor with optional --json
2. `demerzel.cli` → `demerzel.radiantIntegration` [sync, solid, normal]: query python3 --version from /
3. `demerzel.cli` → `demerzel.userConfig` [data-flow, dashed, crow]: read session, workspace labels and Radiant root
4. `demerzel.cli` → `demerzel.core` [sync, solid, normal]: resolve caller and main checkout with Git
5. `demerzel.cli` → `demerzel.herdrBackend` [sync, solid, normal]: probe configured session and resolve the project workspace
6. `demerzel.herdrBackend` → `herdr` [sync, solid, normal]: status --json and api snapshot
7. `herdr` → `demerzel.herdrBackend` [data-flow, dashed, crow]: probe result and snapshot
8. `demerzel.cli` → `demerzel.radiantIntegration` [sync, solid, normal]: diagnose the consumer Radiant pin
9. `demerzel.radiantIntegration` → `radiant` [sync, solid, normal]: run the existing read-only pin gate
10. `demerzel.radiantIntegration` → `git` [sync, solid, normal]: on revision mismatch compare the pin and checkout trees
11. `demerzel.cli` → `claudeCode` [sync, solid, normal]: read auth status and main checkout trust
12. `demerzel.cli` → `codex` [sync, solid, normal]: read login status and main checkout trust
13. `demerzel.cli` → `owner` [data-flow, dashed, crow]: English checks and fixes in text or JSON; exit 0, 1 or 2

## Legend

- Person - human actor (shape person, kind person)
- Container (shape rectangle, kind container)
- External system (dashed outline) (shape rectangle, kind external-system)
- Datastore (cylinder) (shape storage, kind datastore)

## Relationship key

- `────▶` Synchronous call (solid, filled arrow).
- `····▷` Asynchronous message (dotted, open arrow).
- `----<` Data flow (dashed, crow arrow).
