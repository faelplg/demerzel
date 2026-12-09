# TC-0006.1 Build evidence

Status: DONE on 2026-12-09. Merged in #78 (`6fba72e`) with green CI. The independent `radiant-verifier` of 2026-12-09 closed both section 11 gaps and found two minor defects in the guard installer, tracked in #89 and fixed in #91 (`99b272e`) with a cross-vendor critique. See "Independent verification - 2026-12-09" and "Closure - 2026-12-09" at the end of this report.

At hand-off the Build reported: "HOLD for independent acceptance. Local Build verification is recorded below. Both captures and repeatability checks passed. Independent cross-vendor critique and CI remain with the orchestrator; no final acceptance is claimed."

## Entry

Before the first Build edit, HEAD was `64d36189b5f766094b710179e0af5ba0fb1af825`, the activation commit for TC-0006 unit 1. The working tree was clean. Contract revision 5 authorizes outputs 1, 11, 12 and 13 only. No push, PR or real harness execution is authorized; this Build uses no network.

Radiant gate: PASS at `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d`.
Procedure: `skills/radiant-cycle/SKILL.md` v0.1.6 at that pin; Engineering Baseline 0.1 and the project's TypeScript/Bun Profile apply.

## Changed

- `fbea56b`: Spec 0.21 and Plan 0.16 for the full contract, before code, including the G4 fallback and Z2 inheritance limitation. Includes the required Architecture-Drift skip trailer.
- `019ff73`: standalone TypeScript policy, atomic settings writer, ordered guard install and read-only integrity check, with captured parity and refusal tests. No launch caller yet.
- `7808a49`: literal home substitution and a regression test for replacement metacharacters in absolute paths.
- This report records the unit 1 evidence. Unit 2, the guard, core interfaces, launch argv, architecture and owner files were not changed.

## Capture evidence (F1)

Captured on 2026-12-08 UTC (2026-12-07 in America/Sao_Paulo):
`TECBOT_AGY_DIR=<owner-tooling> bun test/herdr/fixtures/agy/capture.ts <owner-tooling>`.
The concrete owner-tooling path was the one authorized in the inbox.
Exit 0: `capture PASS: owner listing unchanged (42 files); normalized fixtures written`.
The script lists all owner files with size and mtime before and after in memory, compares the complete listings, and checks again in finally. The only script outputs were explicit paths in a temporary repository/worktrees. The owner's Python guard was never executed, copied or modified.

The committed `expected.json` is unedited capture output: generate/filter/install/install exit 0, tracked and differing-hook refusals exit 1, original stderr, generated/filtered settings bytes, guard state, hook byte equality and equal exclude lines after both installs. Paths were normalized longest-first using both mkdtemp and realpath spellings, then trusted paths and home. No capture date lives in source.json.

`source.json` SHA-256: `9c5afd8037b75f99fb143add547d77b3c0a2937cc6bd8bd437fac6c1b477afe5`.

| Captured source | SHA-256 |
| --- | --- |
| `generate-session-settings.sh` | `f3f27f1759f5902c8ef854abe39d3356daef1e5ae6d06bbc4f77971f249fe4de` |
| `filter-agy-settings.sh` | `ccb21bbbee13e6b87901375818e352a5f2d5a2c15b7adf083243a7992afde94b` |
| `hooks/install-guard-hook.sh` | `608e50b937e982ad888a37d4038420c706324723c0b3e2a2efb7b78f34f328d3` |
| `session-settings.template.json` | `bf7fac1f8082ed85a905bf12d55d577f70e5f3d6f2ab8e9436b920102255be4e` |

The owner explicitly authorized the second capture in this session, resolving the inbox/contract conflict. After the fixtures were committed in 019ff73, the same command ran again: exit 0, the same 42 unchanged owner files. `git diff --exit-code test/herdr/fixtures/agy` exited 0 with no output. The source.json SHA-256 was unchanged. This proves repeatability on unchanged sources without capture dates.

## Requirement traceability

| Requirement | Evidence |
| --- | --- |
| Output 1 | fbea56b, Spec 2.1/2.4/2.5/3/6/7/9 and Plan increment 15/prerequisites |
| K1 | policy.ts; literal-confinement scan excluding comments; byte parity and case-insensitive key refusal |
| K2 | settings parity, new logs parent, realpath/dedup/order, invalid home, literal home, tecbot-key rejection, existing-file preservation, rename failure cleanup |
| K3 | byte copy/hash, true and false flag, common exclude/idempotence/unterminated line, tracked/differing refusal without writes, missing/nonexecutable/nonregular source, Git listing/status errors, ordered copy/exclude failures |
| K4 | read-only snapshots; symlink and missing tests for all five resources; changed hook hash/flag/format, invalid/nonobject/tecbot settings, nonexecutable guard, first failure names its file |
| K5 | No guard engine or allowlist; copies user hooks; fake hook and executable stub only in tests |
| K6 | Tests import the three named functions from index.ts |
| F1 | Two real captures, 42 unchanged owner files in each, normalized expected/source JSON; second run byte-identical to committed fixtures |
| F2 | Captured generated settings minus tecbot keys equal filtered bytes; writer equals substituted filtered bytes |
| F3 | Fake-guard byte parity and captured flag; exactly one common exclude entry; both captured refusals, missing/nonexecutable sources and nonempty status |
| F4 | No guard payload/decision fixture and no guard execution |

No existing tests were changed. Every new test names the protected behavior and the regression it detects. Failures on initial test development led to a path-bearing install error, symlink-aware test snapshots, and a literal scanner compatible with this repository's TypeScript CLI package. Those initial runs are not red proofs. The module is absent at 5318475, so an import failure there is not counted as evidence.

## Mutation evidence

Baseline before every break: `019ff73` (full SHA below). Every command was
`bun test test/herdr/agy-preparation.test.ts`. Every mutation exited 1 with assertion failures, then the exact pre-mutation file bytes were restored. After each restore, `git status --porcelain` was empty. These changes were never committed. Restored focused tests passed again; the later literal-home fix preserves all mutated rules.

The following table gives one failing test per mutation; names omit the describe prefix. The exact removed/replaced source follows so the proof remains reviewable without temporary logs.

| Mutation | File | Exit | Failing test | Restore / status |
| --- | --- | --- | --- | --- |
| settings-order | `src/herdr/agy/settings.ts` | 1 | writes captured filtered bytes into a new log directory; catches policy, order, filter and mkdir drift | exact bytes restored; clean |
| tecbot-key | `src/herdr/agy/settings.ts` | 1 | refuses a case-insensitive tecbot policy key without replacing settings; catches future unfiltered policy additions | exact bytes restored; clean |
| empty-home | `src/herdr/agy/settings.ts` | 1 | refuses home "" before writes; catches unsafe ssh deny substitution | exact bytes restored; clean |
| parent-mkdir | `src/herdr/agy/settings.ts` | 1 | writes captured filtered bytes into a new log directory; catches policy, order, filter and mkdir drift | exact bytes restored; clean |
| tracked-refusal | `src/herdr/agy/guard.ts` | 1 | refuses captured tracked agents without writes; catches removed collision refusal | exact bytes restored; clean |
| differing-refusal | `src/herdr/agy/guard.ts` | 1 | refuses captured differing agents without writes; catches removed collision refusal | exact bytes restored; clean |
| hook-reserialization | `src/herdr/agy/guard.ts` | 1 | copies hook bytes, hashes them and installs true/false state with one common exclude line; catches reserialization, duplicates and ignored autoApprove | exact bytes restored; clean |
| exclude-duplicate | `src/herdr/agy/guard.ts` | 1 | copies hook bytes, hashes them and installs true/false state with one common exclude line; catches reserialization, duplicates and ignored autoApprove | exact bytes restored; clean |
| ignored-autoapprove | `src/herdr/agy/guard.ts` | 1 | copies hook bytes, hashes them and installs true/false state with one common exclude line; catches reserialization, duplicates and ignored autoApprove | exact bytes restored; clean |
| symlink-accepted | `src/herdr/agy/guard.ts` | 1 | refuses symlink .agents read-only; catches followed links or absent guard acceptance | exact bytes restored; clean |
| changed-hooks | `src/herdr/agy/guard.ts` | 1 | refuses changed hooks; catches integrity validation bypass | exact bytes restored; clean |
| missing-script | `src/herdr/agy/guard.ts` | 1 | refuses missing script read-only; catches followed links or absent guard acceptance | exact bytes restored; clean |

Baseline full SHA: `019ff73dd76c710b04e5e8ebfba71c123912fe54`.

### settings-order

```diff
diff --git a/src/herdr/agy/settings.ts b/src/herdr/agy/settings.ts
index 89b7eb1..7c00f0c 100644
--- a/src/herdr/agy/settings.ts
+++ b/src/herdr/agy/settings.ts
@@ -12,8 +12,8 @@ export function writeAgySettings(input: { file: string; worktree: string; home:
     const trusted = [...input.trustedWorkspaces];
     if (!trusted.includes(worktree)) trusted.push(worktree);
     const settings = {
-      agentMode: policy.agentMode,
       allowNonWorkspaceAccess: policy.allowNonWorkspaceAccess,
+      agentMode: policy.agentMode,
       trustedWorkspaces: trusted,
       permissions: { ...policy.permissions, deny: policy.permissions.deny.map((entry) => entry.replace("<HOME>", input.home)) },
     };
```

### tecbot-key

```diff
diff --git a/src/herdr/agy/settings.ts b/src/herdr/agy/settings.ts
index 89b7eb1..37c80f5 100644
--- a/src/herdr/agy/settings.ts
+++ b/src/herdr/agy/settings.ts
@@ -18,7 +18,7 @@ export function writeAgySettings(input: { file: string; worktree: string; home:
       permissions: { ...policy.permissions, deny: policy.permissions.deny.map((entry) => entry.replace("<HOME>", input.home)) },
     };
     // Check the policy as well as the emitted object, so a future policy key cannot slip through.
-    if ([...Object.keys(policy), ...Object.keys(settings)].some(isTecbotKey)) throw new Error("settings cannot contain a tecbot-prefixed key");
+
     const text = JSON.stringify(settings, null, 2) + "\n";
     mkdirSync(dirname(input.file), { recursive: true });
     temporary = join(dirname(input.file), `.agy-settings-${randomUUID()}`);
```

### empty-home

```diff
diff --git a/src/herdr/agy/settings.ts b/src/herdr/agy/settings.ts
index 89b7eb1..59a0f97 100644
--- a/src/herdr/agy/settings.ts
+++ b/src/herdr/agy/settings.ts
@@ -7,7 +7,7 @@ export type SettingsResult = { ok: true } | { ok: false; message: string };
 export function writeAgySettings(input: { file: string; worktree: string; home: string; trustedWorkspaces: readonly string[] }): SettingsResult {
   let temporary: string | undefined;
   try {
-    if (!input.home || !isAbsolute(input.home)) throw new Error("home must be a non-empty absolute path");
+    if (input.home && !isAbsolute(input.home)) throw new Error("home must be absolute");
     const worktree = realpathSync(input.worktree);
     const trusted = [...input.trustedWorkspaces];
     if (!trusted.includes(worktree)) trusted.push(worktree);
```

### parent-mkdir

```diff
diff --git a/src/herdr/agy/settings.ts b/src/herdr/agy/settings.ts
index 89b7eb1..a3c3e6a 100644
--- a/src/herdr/agy/settings.ts
+++ b/src/herdr/agy/settings.ts
@@ -20,7 +20,7 @@ export function writeAgySettings(input: { file: string; worktree: string; home:
     // Check the policy as well as the emitted object, so a future policy key cannot slip through.
     if ([...Object.keys(policy), ...Object.keys(settings)].some(isTecbotKey)) throw new Error("settings cannot contain a tecbot-prefixed key");
     const text = JSON.stringify(settings, null, 2) + "\n";
-    mkdirSync(dirname(input.file), { recursive: true });
+
     temporary = join(dirname(input.file), `.agy-settings-${randomUUID()}`);
     writeFileSync(temporary, text, { flag: "wx" });
     renameSync(temporary, input.file);
```

### tracked-refusal

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..8408053 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -28,7 +28,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     step = "tracked-agents"; file = directory;
     const tracked = git(input.worktree, ["ls-files", "--", guardFiles.directory], input.env);
     if (tracked.code !== 0) throw new Error(`${directory}: git ls-files failed: ${tracked.stderr}`);
-    if (tracked.stdout) throw new Error(`${directory}: tracked entries; merge by hand`);
+
     step = "existing-hooks"; file = hooks;
     if (existsSync(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error(`${hooks}: exists and differs`);
     step = "copy-hooks"; file = hooks;
```

### differing-refusal

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..3de2837 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -30,7 +30,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     if (tracked.code !== 0) throw new Error(`${directory}: git ls-files failed: ${tracked.stderr}`);
     if (tracked.stdout) throw new Error(`${directory}: tracked entries; merge by hand`);
     step = "existing-hooks"; file = hooks;
-    if (existsSync(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error(`${hooks}: exists and differs`);
+
     step = "copy-hooks"; file = hooks;
     mkdirSync(directory, { recursive: true });
     copyFileSync(source, hooks);
```

### hook-reserialization

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..bc4826d 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -33,7 +33,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     if (existsSync(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error(`${hooks}: exists and differs`);
     step = "copy-hooks"; file = hooks;
     mkdirSync(directory, { recursive: true });
-    copyFileSync(source, hooks);
+    writeFileSync(hooks, JSON.stringify(JSON.parse(readFileSync(source, "utf8")), null, 2) + "\n");
     const hooksSha256 = sha256(hooks);
     step = "exclude";
     const common = git(input.worktree, ["rev-parse", "--path-format=absolute", "--git-common-dir"], input.env);
```

### exclude-duplicate

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..a5b19a7 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -42,7 +42,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     mkdirSync(dirname(exclude), { recursive: true });
     const text = existsSync(exclude) ? readFileSync(exclude, "utf8") : "";
     const entry = `${guardFiles.directory}/`;
-    if (!text.split("\n").includes(entry)) appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
+    appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
     step = "guard-state"; file = join(directory, guardFiles.state);
     writeFileSync(join(directory, guardFiles.state), guardState(input.autoApprove));
     step = "status"; file = directory;
```

### ignored-autoapprove

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..9db5e9c 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -44,7 +44,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     const entry = `${guardFiles.directory}/`;
     if (!text.split("\n").includes(entry)) appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
     step = "guard-state"; file = join(directory, guardFiles.state);
-    writeFileSync(join(directory, guardFiles.state), guardState(input.autoApprove));
+    writeFileSync(join(directory, guardFiles.state), guardState(true));
     step = "status"; file = directory;
     const status = git(input.worktree, ["status", "--porcelain", "--", guardFiles.directory], input.env);
     if (status.code !== 0 || status.stdout) throw new Error(`${directory}: git status is not empty: ${status.stderr || status.stdout}`);
```

### symlink-accepted

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..d28ac51 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -1,4 +1,4 @@
-import { constants, accessSync, appendFileSync, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
+import { constants, accessSync, appendFileSync, copyFileSync, existsSync, statSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
 import { createHash } from "node:crypto";
 import { dirname, join } from "node:path";
 import type { Env } from "../../core/env.ts";
@@ -9,7 +9,7 @@ export type GuardResult = { ok: true } | { ok: false; step: string; message: str
 type Installed = { ok: true; hooksSha256: string } | { ok: false; step: string; message: string };
 const sha256 = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex");
 function regular(file: string, executable = false): void {
-  if (!lstatSync(file).isFile()) throw new Error(`${file}: expected a regular file, not a symlink`);
+  if (!statSync(file).isFile()) throw new Error(`${file}: expected a regular file, not a symlink`);
   if (executable) accessSync(file, constants.X_OK);
 }
 function settingsObject(file: string): void {
@@ -57,7 +57,7 @@ export function checkGuard(input: { worktree: string; guardDir: string; hooksSha
   const directory = join(input.worktree, guardFiles.directory);
   let file = directory;
   try {
-    if (!lstatSync(directory).isDirectory()) throw new Error("expected a real directory, not a symlink");
+    if (!statSync(directory).isDirectory()) throw new Error("expected a real directory, not a symlink");
     file = join(directory, guardFiles.hooks);
     regular(file);
     if (sha256(file) !== input.hooksSha256) throw new Error("hooks SHA-256 changed");
```

### changed-hooks

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..f2e4494 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -60,7 +60,7 @@ export function checkGuard(input: { worktree: string; guardDir: string; hooksSha
     if (!lstatSync(directory).isDirectory()) throw new Error("expected a real directory, not a symlink");
     file = join(directory, guardFiles.hooks);
     regular(file);
-    if (sha256(file) !== input.hooksSha256) throw new Error("hooks SHA-256 changed");
+
     file = join(directory, guardFiles.state);
     regular(file);
     if (readFileSync(file, "utf8") !== guardState(input.autoApprove)) throw new Error("guard state content changed");
```

### missing-script

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 204a8ad..dc7c62c 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -68,7 +68,6 @@ export function checkGuard(input: { worktree: string; guardDir: string; hooksSha
     regular(file);
     settingsObject(file);
     file = join(input.guardDir, guardFiles.script);
-    regular(file, true);
     return { ok: true };
   } catch (error) {
     return { ok: false, step: "check", message: `${file}: ${error instanceof Error ? error.message : String(error)}` };
```

## Verification evidence

| Command / observation | Exit | Result |
| --- | --- | --- |
| `bun run typecheck` | 0 | Strict TypeScript passes |
| `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun test` | 0 | 629 pass, 0 fail, 3384 assertions, 30 files, 172.99 seconds |
| `bun test test/herdr/agy-preparation.test.ts` | 0 | 43 pass, 0 fail, after all source changes |
| `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun run check` | 0 | Typecheck; 245 core tests without Python; 384 herdr/CLI/Radiant tests; 0 failures |
| `check_project.py .` at the pinned checkout | 0 | PASS at ba7011b, typescript-bun stack pack |
| `check_contract.py <TC-0006> --profile docs/project/ENGINEERING-PROFILE.md` | 0 | Template 0.4; ports-and-adapters, solid-lsp, test-strategy |
| `.github/tests/architecture-drift.test.sh` | 0 | 15 drift guard cases pass |
| `bun .github/scripts/architecture-drift.ts 64d3618 HEAD` | 0 | Required reason-bearing trailer accepted |
| `git diff --check 64d3618` | 0 | No whitespace errors |
| Contract section 11 read-only-path diff | 0 | No changes in any protected path |
| `rg -n '/Users/|/home/|\.local/share' src/ test/herdr/fixtures/agy/` | 1 | No owner-home or private-tooling path hits |
| Radiant checkout `git status --porcelain` | 0 | Empty |

The aggregate check's focused suite includes the final literal-home regression test. The full suite also ran once before that last test was added (628 pass, 0 fail); the final rerun above contains all 629 tests. Architecture model validation/regeneration and the real herdr scenario are unit 2 work: no architecture files or runtime callers changed in unit 1.

## Engineering notes

No runtime dependency or process site was added. Git goes through core/git.ts. The owner-script runner is only the manual capture under test fixtures; check never calls it. The settings writer uses an exclusive temporary file in the destination directory and rename. The guard check rejects symlinks with lstat and does not write. The module is deliberately uncalled until unit 2. The architecture drift exemption is scoped to that fact.

## Remaining limitations

- Unit 1 is not an agy dispatch implementation. Q3/Q4, the unit 2 red proofs, real herdr scenario and owner-present smoke remain with unit 2/orchestrator. No real harness was run and no model resources were used here.
- The guard remains the owner's Python implementation. Its allowlist resolves relative paths against agent-supplied Cwd; with auto-approve enabled, an outside-worktree Cwd may be approved. Pinning Cwd is a proposed Tecbot-side follow-up, outside this Build.
- agy can wait for human approval. Read-only roles depend on agy's exact plan-mode behavior, including Q3b's return-file approval outcome, still unmeasured here.
- Unit 2 pins guard env overrides in the tab. Empty-value acceptance does not prove server-inherited overrides are cleared in the pane, and hook environment forwarding still needs Q4. K2/K3 read none of these overrides.
- Settings are outside the worktree; guard state is inside .agents, which the owner guard denies. Settings policy still has two sources (Demerzel and the owner's manual template), pinned only to this capture. The guard/allowlist has no Demerzel copy.
- The common info/exclude affects all project worktrees. Settings and guard files persist after close.
- A reboot removes the /tmp shim; the owner must recreate it. herdr env/agy launch compatibility was established by the contract on herdr 0.9.5 / agy 1.5.23, not by this unit. The minimum herdr stays 0.9.0; older servers may fail launch after guard installation.
- Unknown cli branches still need backend code; routing still does not enforce vendor independence. Both are contract limitations, not additional work performed here.
- Independent cross-vendor security critique (including its own capture rerun) and CI links are pending orchestrator evidence. No network, push or PR was performed.

## Learn Back candidate

The contract proposes thin manual-tool wrappers over these preparation functions to remove duplicate settings policy, plus Tecbot guard Cwd containment and routing vendor independence follow-ups. They were not opened here because this Build forbids network and external writes. No memory was updated.

## Delivery diff

All changes are local commits. No push or PR. Only the unit 1 allowed paths changed. The final report commit follows the three implementation/documentation commits listed above. `git status --porcelain` is checked after committing this report.

`git diff --stat 64d3618..HEAD` after the report commit (the same net diff as the pre-commit working tree):

<!-- stat-begin -->
```text
 docs/project/PLAN.md                               |  21 +-
 docs/project/SPEC.md                               | 231 +++++++++++--
 ...026-12-08-tc-0006-1-radiant-harness-adapters.md | 375 +++++++++++++++++++++
 src/herdr/agy/guard.ts                             |  76 +++++
 src/herdr/agy/index.ts                             |   2 +
 src/herdr/agy/policy.ts                            |  27 ++
 src/herdr/agy/settings.ts                          |  33 ++
 test/herdr/agy-preparation.test.ts                 | 218 ++++++++++++
 test/herdr/fixtures/agy/capture.ts                 |  95 ++++++
 test/herdr/fixtures/agy/expected.json              |  57 ++++
 test/herdr/fixtures/agy/source.json                |   6 +
 11 files changed, 1113 insertions(+), 28 deletions(-)
```
<!-- stat-end -->

Total changed lines (added plus removed): <!-- total -->1141<!-- /total -->. This is below the contract's roughly 2,000-line stop point.

## Critique round 1 amendment - 2026-12-08

Authorization: `dmz-77-fix1.md` in the Tecbot inbox, with the supplied critique `dmz-77-crit1-full.txt`. The reviewer reported PASS-WITH-CHANGES, 0 blocker, 0 major, 3 minor and 2 nit. All five findings were applied within the unit 1 paths. This amendment preserves the original Build evidence and diff snapshot above. Entry HEAD was `fb1ff05`, clean. Local fix commit: `53a768a`.

| Finding | Change and behavior evidence |
| --- | --- |
| 1, security | Installer lstat preflight rejects an existing non-directory .agents, symlink/nonregular hooks (including dangling links) and symlink/nonregular state before any write. Only ENOENT means absent. Five symlink cases snapshot the entire scratch root, including outside targets, and prove no writes; three nonregular destination cases also refuse without writes. |
| 2, fixture scan | Tests read both fixture JSON files and reject /private/, /var/folders/, /Users/, /home/, .local/share and the capture folder prefix. source.json must have exactly the four source keys and only 64-hex SHA-256 values, so a date or extra metadata fails. |
| 3, compiler scanner | Uses ts.createScanner from the existing typescript 7.0.2 export typescript/unstable/ast. The package root exports version metadata only. Literal checks use compiler string/template/regex tokens, skip comments, rescan expression regex tokens and template interpolation tails, and test division beside literals/comments, regex after control parentheses and nested braces in templates. No dependency or lockfile change. |
| 4, diagnostics | Internal custom errors omit path prefixes; the boundary adds the active file once. Tests assert exact install/check messages for differing hooks and non-object settings. |
| 5, capture/Plan polish | mkdirSync is a static import; the unused marker write is removed; capture also rejects /var/folders/. Plan's Revision 0.16 line is grouped with the previous revisions before Feito. |

The existing ordered-failure test was updated from expecting a copy-step failure for a non-directory .agents to expecting the new existing-directory refusal. The later exclude failure still proves that no guard state is written. The policy scan was replaced as noted above; other existing behavior tests remain intact.

No owner capture was rerun: fixtures did not need changes. `git diff --exit-code fb1ff05 -- test/herdr/fixtures/agy/expected.json test/herdr/fixtures/agy/source.json` passes. The capture changes are static cleanup and stricter leak rejection, with no intended output change.

### Security reproduction and mutation

The new five-case test group was also run against the exact guard.ts from fb1ff05, temporarily substituted without discarding other edits. Command: `bun test test/herdr/agy-preparation.test.ts -t 'refuses symlinked destination'`. Exit 1, all five tests failed by assertion because the old installer accepted the symlink destinations. The fixed file bytes were restored immediately.

After the fix commit, a second proof deliberately removed its destination preflight checks, keeping the behavioral tests unchanged:

Baseline commit: `53a768af70d8a46da22b430a365d9d84c9534418`.

File: `src/herdr/agy/guard.ts`. Exact removed/replaced lines:

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index 17e5d95..4a29d8f 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -43,11 +43,9 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     if (tracked.code !== 0) throw new Error(`git ls-files failed: ${tracked.stderr}`);
     if (tracked.stdout) throw new Error("tracked entries; merge by hand");
     step = "existing-directory"; file = directory;
-    destination(directory, true);
     step = "existing-hooks"; file = hooks;
-    if (destination(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error("exists and differs");
+    if (existsSync(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error("exists and differs");
     step = "existing-state"; file = join(directory, guardFiles.state);
-    destination(file);
     step = "copy-hooks"; file = hooks;
     mkdirSync(directory, { recursive: true });
     copyFileSync(source, hooks);
```

Command: `bun test test/herdr/agy-preparation.test.ts -t 'refuses symlinked destination'`. Exit 1. Failing tests:

- refuses symlinked destination directory before writes; catches outside-worktree write-through
- refuses symlinked destination hooks before writes; catches outside-worktree write-through
- refuses symlinked destination dangling-hooks before writes; catches outside-worktree write-through
- refuses symlinked destination state before writes; catches outside-worktree write-through
- refuses symlinked destination dangling-state before writes; catches outside-worktree write-through

Restore: exact pre-mutation source bytes. `git status --porcelain` was empty after restore. The restored full focused suite then passed 54 tests, 0 failures. Neither the historical red proof nor this mutation was committed. All effects stayed in temporary fixture repositories and targets; no owner files or real harness were used.

### Round 1 verification

| Command | Exit | Result |
| --- | --- | --- |
| `bun run typecheck` | 0 | Pass |
| `bun test test/herdr/agy-preparation.test.ts` | 0 | 54 pass, 0 fail, 234 assertions |
| `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun test` | 0 | 640 pass, 0 fail, 3437 assertions, 30 files, 173.72 seconds |
| `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun run check` | 0 | Typecheck, 245 core tests without Python, 395 herdr/CLI/Radiant tests; 0 failures |
| Pinned `check_project.py .` | 0 | PASS at ba7011b; typescript-bun |
| Fixture JSON diff against fb1ff05 | 0 | No change |
| `git diff --check 64d3618` | 0 | No whitespace errors |
| `bun .github/scripts/architecture-drift.ts 64d3618 HEAD` | 0 | Existing reason-bearing trailer accepted |

The source and tests stayed unchanged during both final gate runs. Path-scope validation passed. No push, PR, network, owner capture or real harness execution was performed.

Independent confirmation of these fixes and CI remain with the orchestrator. The Build does not turn the supplied critique into an independent acceptance of its own fixes.

### Round 1 delivery size

The local fix is 53a768a; this amendment is committed separately. The final working tree is checked clean after the evidence commit. Updated `git diff --stat 64d3618..HEAD` (same net diff before committing the report):

<!-- round1-stat-begin -->
```text
 docs/project/PLAN.md                               |  21 +-
 docs/project/SPEC.md                               | 231 ++++++++--
 ...026-12-08-tc-0006-1-radiant-harness-adapters.md | 471 +++++++++++++++++++++
 src/herdr/agy/guard.ts                             |  93 ++++
 src/herdr/agy/index.ts                             |   2 +
 src/herdr/agy/policy.ts                            |  27 ++
 src/herdr/agy/settings.ts                          |  33 ++
 test/herdr/agy-preparation.test.ts                 | 299 +++++++++++++
 test/herdr/fixtures/agy/capture.ts                 |  93 ++++
 test/herdr/fixtures/agy/expected.json              |  57 +++
 test/herdr/fixtures/agy/source.json                |   6 +
 11 files changed, 1305 insertions(+), 28 deletions(-)
```
<!-- round1-stat-end -->

Total changed lines versus 64d3618: <!-- round1-total -->1333<!-- /round1-total -->, below the roughly 2,000-line stop point.

## PR #78 exclude-symlink amendment - 2026-12-08

Authorization: Tecbot inbox `dmz-78-exclude.md`, relaying the owner's instruction to fix [the Copilot exclude finding](https://github.com/faelplg/demerzel/pull/78#discussion_r4836419784) with tests and mutation, locally without push, PR or a review-thread reply/resolution. Entry HEAD was `50a230d`, clean. Fix commit: `e19cb07`.

### Changed and reproduced behavior

Only the exclude step changes: its read condition now calls `destination(exclude)` rather than existsSync. The existing helper uses lstat, treats only ENOENT as absent, and refuses symlinks (including dangling links) and other nonregular files before reading or appending. Refusal is exactly `{ ok: false, step: "exclude", message: "<exclude>: expected a regular file, not a symlink" }`. The unused existsSync import was removed. Earlier hook-copy steps and later flag/status steps retain their order; the tests check the flag is not written after this refusal.

Five behavior tests cover a linked exclude with an outside target, a dangling link, a directory, a regular file without a trailing newline and a missing file/parent directory. The positive cases run installation twice, checking exact bytes and exactly one .agents/ entry. Before the source fix, the three refusal tests ran against 50a230d and exited 1 with assertion failures: the outside file gained .agents/, the dangling target was created, and the directory returned an EISDIR message instead of the specified refusal. This is a real filesystem reproduction, not an import failure.

The owner's install-guard-hook.sh has the same symlink behavior: its lines 21-23 compute exclude, touch it, then grep/append through the path. That source was inspected read-only, not run. The port is deliberately stricter for this refusal at the reviewer's request. Existing regular/missing-file parity and the committed golden JSON remain unchanged. No owner capture was rerun.

### Exclude mutation evidence

Baseline: `e19cb07bbaf592e8bd8bd4d86f81680740ca6a7c` with a clean tree. The mutation restored existsSync in place of the new destination check, including its import.

| Mutation | File | Command | Exit | Failing tests | Restore / status |
| --- | --- | --- | --- | --- | --- |
| Follow exclude links again | `src/herdr/agy/guard.ts` | `bun test test/herdr/agy-preparation.test.ts -t 'refuses unsafe exclude'` | 1 | unsafe exclude symlink, dangling, directory (full names below) | exact source restored; clean |

Exact removed/replaced lines:

```diff
diff --git a/src/herdr/agy/guard.ts b/src/herdr/agy/guard.ts
index ffccbf9..17e5d95 100644
--- a/src/herdr/agy/guard.ts
+++ b/src/herdr/agy/guard.ts
@@ -1,4 +1,4 @@
-import { constants, accessSync, appendFileSync, copyFileSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
+import { constants, accessSync, appendFileSync, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
 import { createHash } from "node:crypto";
 import { dirname, join } from "node:path";
 import type { Env } from "../../core/env.ts";
@@ -57,7 +57,7 @@ export function installGuard(input: { worktree: string; guardDir: string; autoAp
     if (common.code !== 0 || !common.stdout) throw new Error(`git common directory failed: ${common.stderr}`);
     const exclude = join(common.stdout, "info", "exclude"); file = exclude;
     mkdirSync(dirname(exclude), { recursive: true });
-    const text = destination(exclude) ? readFileSync(exclude, "utf8") : "";
+    const text = existsSync(exclude) ? readFileSync(exclude, "utf8") : "";
     const entry = `${guardFiles.directory}/`;
     if (!text.split("\n").includes(entry)) appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
     step = "guard-state"; file = join(directory, guardFiles.state);
```

Failing test names:

- refuses unsafe exclude symlink; catches writes through a linked or nonregular git exclude
- refuses unsafe exclude dangling; catches writes through a linked or nonregular git exclude
- refuses unsafe exclude directory; catches writes through a linked or nonregular git exclude

All three failures were assertions, with the same filesystem outcomes as the pre-fix reproduction. The exact source bytes were restored, and `git status --porcelain` was empty before final verification. The restored focused suite passed 59 tests, 0 failures, 252 assertions. The mutation was not committed.

### Exclude-fix verification

| Command | Exit | Result |
| --- | --- | --- |
| `bun run typecheck` | 0 | Pass |
| `bun test test/herdr/agy-preparation.test.ts` | 0 | 59 pass, 0 fail, 252 assertions after mutation restore |
| `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun run check` | 0 | Typecheck; 245 core tests without Python; 400 herdr/CLI/Radiant tests; 0 failures |
| Initial `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun test` | 1 | 644 pass, 1 fail: existing backend confirmation test exceeded 5000 ms while check ran concurrently |
| Full serial rerun of `DEMERZEL_RADIANT_ROOT=<pinned-checkout> bun test` | 0 | 645 pass, 0 fail, 3455 assertions, 30 files, 170.92 seconds |
| `bun test test/herdr/backend.test.ts -t 'an agent that started but answered badly'` | 0 | 1 pass, 0 fail, 354 ms |
| Pinned `check_project.py .` | 0 | PASS at ba7011b; typescript-bun |
| Fixture JSON diff against 50a230d | 0 | Unchanged |
| `git diff --check 64d3618` | 0 | No whitespace errors |
| Architecture drift check against 64d3618 | 0 | Existing reason-bearing trailer accepted |

The initial full-suite failure was `lost or broken confirmations (third verification of TC-0002) > an agent that started but answered badly`, at backend.test.ts:895, after 5094 ms. It also passed in the aggregate check (274 ms). No backend or timeout code was changed for it. The full serial rerun passed all 645 tests. The cause of that one timing failure is not established, and these reruns do not prove it cannot recur.

No owner files, fixture JSON, other installer steps, dependency files or architecture files were changed. No network, push, PR, real harness or review-thread action was performed.

### Exclude-fix delivery size

Fix commit: e19cb07; this evidence amendment is committed separately. Final status is checked after the report commit. Diff versus the entry commit, `git diff --stat 50a230d..HEAD` (same net diff before the report commit):

<!-- exclude-stat-begin -->
```text
 ...026-12-08-tc-0006-1-radiant-harness-adapters.md | 86 ++++++++++++++++++++++
 src/herdr/agy/guard.ts                             |  4 +-
 test/herdr/agy-preparation.test.ts                 | 25 +++++++
 3 files changed, 113 insertions(+), 2 deletions(-)
```
<!-- exclude-stat-end -->

Cumulative changed lines versus 64d3618: <!-- exclude-total -->1444<!-- /exclude-total -->, below the roughly 2,000-line stop point. The fix touches only guard.ts, its behavior test file and this report. Independent confirmation and CI remain with the orchestrator.

## Orchestrator acceptance record - 2026-12-09

Recorded by the orchestrator (`claude-code`, model `claude-opus-5-5`) after the merge, from the PR, the CI runs, the critique text kept in the Tecbot inbox and the code on `main`. The Build evidence above is unchanged.

### Merge and CI

PR #78 was merged on 2026-12-08 at 15:30 UTC as `6fba72e`, closing #77. Every workflow passed on its final head, `908f998`:

| Workflow | Result |
| --- | --- |
| [check](https://github.com/faelplg/demerzel/actions/runs/48091895564) (macOS and Ubuntu) | success |
| [architecture](https://github.com/faelplg/demerzel/actions/runs/48091895582) | success |
| pr-link | success |

On `main` at `8f78ed1`, `bun test test/herdr/agy-preparation.test.ts` passed 59 tests with 0 failures.

### Critique round 1

Reviewer: agy 1.5.23, Gemini 4 Neon (High), role `radiant-grill`, run read-only on the Build commits `64d3618..fb1ff05` from the brief `dmz-77-crit.md`. Full text: Tecbot inbox `dmz-77-crit1-full.txt`. Verdict: PASS-WITH-CHANGES, 0 blocker, 0 major, 3 minor, 2 nit.

Each finding was checked against that text, the fix commit `53a768a` and the code on `main`:

| Finding, as the reviewer wrote it | Fix on `main` | Protected by |
| --- | --- | --- |
| 1, minor, security: `installGuard` follows a symlinked `.agents`, `hooks.json` (including a dangling one) or `tecbot-guard.json` and writes outside the worktree | `destination()` in `src/herdr/agy/guard.ts` refuses each before any write; only `ENOENT` means absent | 5 symlink and 3 nonregular destination tests, each comparing a snapshot of the whole scratch root, and the security mutation of "Security reproduction and mutation" |
| 2, minor: no test keeps the fixtures free of private paths, as section 11 "Focused verification" asks | New fixture scan test | Rejects `/private/`, `/var/folders/`, `/Users/`, `/home/`, `.local/share` and the capture prefix; `source.json` must hold only the four SHA-256 digests |
| 3, minor: the literal-scanner regex can pair a division slash with a later one | `policyLiterals()` uses `ts.createScanner` from the existing `typescript` devDependency | A tokenizer test with division, regex after a control parenthesis, comments and nested template braces |
| 4, nit: path prefix duplicated in error messages | Thrown errors omit the path; the boundary adds it once | Exact-message assertions for differing hooks and a non-object settings file |
| 5, nit: capture and Plan polish | Static `mkdirSync`, unused marker write removed, `/var/folders/` rejected in the capture, Plan revision line moved | No test; cleanup only |

The report's round 1 table matches the reviewer's text on every finding. The reviewer also listed as clean: the installer only installs the owner's Python guard, without copying its decisions or allowlist; settings parity with the owner's scripts; policy literals confined to `policy.ts`; fixtures without dates or leaked paths; the 12 mutations targeting their rules; and the scope and drift trailer.

### Round 2 and the Copilot finding

The PR description reports round 2 as "PASS. All 5 resolved, no new blocker or major". Its text was not kept: nothing in the Tecbot inbox or notes holds it. The description already carried that line at 05:32 UTC on 2026-12-08, before `e19cb07`.

Copilot found on the PR that a symlinked `.git/info/exclude` let the installer append outside the Git directory. `e19cb07` fixed it with `destination()`, 5 behavior tests and a mutation, recorded in "PR #78 exclude-symlink amendment" above. No cross-vendor critique reviewed that fix.

### Gaps against contract section 11

Section 11, "Independent critique", asks for a `radiant-verifier` that runs the parity tests and reruns the F1 capture against `~/.local/share/tecbot-agy`, showing no fixture diff. What ran differs in two ways:

1. The reviewer ran as `radiant-grill` under a brief that forbade running tests, builds and the capture script. The parity tests ran in the Build and in CI, but no independent verifier reran the F1 capture.
2. Round 2 has no retained text, and `e19cb07` came after it, so the last change to the guard installer has no cross-vendor review.

The vendor rule holds: Gemini through agy is neither the contract author's vendor (Anthropic) nor the Build's (OpenAI).

### State and next step

HOLD. Unit 1 meets every other criterion of section 12. To close it, the owner either:

- runs a `radiant-verifier` in a vendor other than both the contract author's (Anthropic) and the Build's (OpenAI), as section 11 requires for the security part, for example agy with Gemini, that reruns the F1 capture, runs the parity tests and reviews `e19cb07`, with its full text kept in this report; or
- accepts the two gaps as they are, with the decision recorded here.

Neither blocks unit 2, whose precondition is unit 1 merged and probes Q3 and Q4 passed.

## Independent verification - 2026-12-09

This closes the two gaps named in "Gaps against contract section 11" above, with the owner's first option.

- Verifier: `radiant-verifier`, agy 1.5.27, Gemini 4 Neon (High). Neither the contract author's vendor (Anthropic) nor the Build's (OpenAI), as section 11 requires for the security part.
- Where: herdr session `lab`, workspace `demerzel`, tab `verify-tc-0006-1`, closed after the result was collected. The tab ran in a clean detached worktree at `origin/main` (`106ba07`), removed afterwards, with agy session settings and the guard from the owner's scripts.
- Brief: Tecbot inbox `dmz-77-verify.md`, written by the orchestrator. The owner approved each command agy ran outside its sandbox, one at a time.
- Effects checked by the orchestrator after the run: no tracked file changed, and the fixtures were byte-identical. The only write under `~/.local/share/tecbot-agy` was the guard's own log. The verifier ran `bun install --frozen-lockfile --offline` to hydrate `node_modules/` from Bun's local cache, which the brief did not list. It is offline and ignored by Git.

### Gaps closed

1. F1 capture rerun by an independent verifier: `capture PASS: owner listing unchanged (58 files)`, then `git diff --exit-code test/herdr/fixtures/agy` exit 0. The owner's scripts are unchanged since the 2026-12-07 capture. The parity tests pass: 59 pass, 0 fail.
2. Cross-vendor review of `e19cb07`: done. Its tests and recorded mutation are real, and the review found the two defects below in the same `exclude` path.

### Findings and orchestrator reproduction

The orchestrator reproduced both minor findings end to end against `106ba07`, with a script that calls `installGuard` on scratch repositories under `/tmp`:

| Finding | Reproduction |
| --- | --- |
| 1, minor, security: `<git-common-dir>/info` as a symlink to an outside directory is followed | `installGuard` returned `{"ok":true,...}` and appended `.agents/` to `<outside>/exclude`, outside the Git directory |
| 2, minor: `.git/info/exclude` is checked only after `copy-hooks` | With `exclude` as a symlink, `installGuard` refused at `step: "exclude"` but left `.agents/hooks.json` in the worktree; `git status --porcelain` showed `?? .agents/` |
| 3, nit: no test for a symlinked source `hooks.json` | Not reproduced; the code refuses it through `regular(source)` |

All three are tracked in [faelplg/demerzel#89](https://github.com/faelplg/demerzel/issues/89), to be fixed before the unit 2 Build, which is the first caller of `installGuard`. Until then nothing calls this code, so there is no runtime effect.

### State and next step

HOLD until #89 is fixed and its fix is critiqued in a vendor other than its Build's. Then unit 1 is `DONE`: every section 12 criterion has its evidence, and each objection was accepted with a fix.

### Closure - 2026-12-09

#89 is fixed in [#91](https://github.com/faelplg/demerzel/pull/91), merged as `99b272e` with green CI on both runners. `installGuard` now checks `<git-common-dir>/info` and `info/exclude` in an `existing-exclude` preflight before any write, and every refusal names the type it found. The fix was built by `claude-code` and critiqued by `radiant-verifier` on agy 1.5.27 with `gemini-4-neon-high`: PASS, with one minor and two nits, all fixed in round 2. A Copilot review on the wording was fixed in round 3. The evidence, mutations M1 to M6 and the critique are in `2026-12-09-89-guard-exclude-preflight.md`.

Unit 1 is `DONE`. TC-0006 stays `ACTIVE` for unit 2, and increment 15 of the Plan moves to Feito only when the whole contract is `DONE`.

### Verifier report, verbatim

The verifier's full text, as it wrote it to `.radiant/reports/TC-0006.1-verify.md` in the worktree. Only its title is dropped and its headings nested under this section.

#### Verdict

**PASS-WITH-CHANGES** (0 blocker, 0 major, 2 minor, 1 nit)

- Role: `radiant-verifier` (independent cross-vendor review; neither Anthropic nor OpenAI)
- Model: Gemini 4 Neon (High)
- Target: `origin/main` at `106ba07` (merged unit 1 `6fba72e`, PR #78; commits inspected: `53a768a`, `e19cb07`, `64d3618..6fba72e`)
- Date: 2026-12-09

The two section 11 gaps from the 2026-12-09 orchestrator acceptance record are closed: the parity tests pass, the F1 capture rerun against `~/.local/share/tecbot-agy` produces zero fixture diff with the owner directory unchanged, all five round 1 fixes in `53a768a` remain intact, and `e19cb07` was audited in full. Two minor findings remain in the `exclude` path of `installGuard` (symlinked `<git-common-dir>/info` directory bypass and partial worktree writes before `exclude` refusal), plus one test-coverage nit.

#### Commands run

Note: the fresh worktree lacked `node_modules/` (gitignored), so `bun test` initially failed to resolve `typescript/unstable/ast`. Dev dependencies were hydrated offline from Bun's local cache with zero network access before rerunning step 1.

| # | Command | Exit | Key output lines |
| --- | --- | --- | --- |
| 0a | `git rev-parse --short HEAD` | 0 | `106ba07` |
| 0b | `git status --porcelain` | 0 | (empty) |
| 0c | `git diff --stat 64d3618 6fba72e -- src test` | 0 | `8 files changed, 635 insertions(+)` (`src/herdr/agy/{guard,index,policy,settings}.ts`, `test/herdr/agy-preparation.test.ts`, `test/herdr/fixtures/agy/{capture.ts,expected.json,source.json}`) |
| 0d | `git diff --stat 6fba72e HEAD -- src/herdr/agy test/herdr/agy-preparation.test.ts test/herdr/fixtures/agy` | 0 | (empty; unit 1 code and fixtures unchanged on `main` since merge) |
| 1a | `bun test test/herdr/agy-preparation.test.ts` (before offline install) | 1 | `error: Cannot find module 'typescript/unstable/ast'` |
| 1b | `bun install --frozen-lockfile --offline` | 0 | `+ @types/bun@1.4.2`, `+ typescript@7.0.2`, `6 packages installed [25.00ms]` |
| 1c | `bun test test/herdr/agy-preparation.test.ts` | 0 | `59 pass`, `0 fail`, `252 expect() calls`, `Ran 59 tests across 1 file. [1307.00ms]` |
| 2a | `bun test/herdr/fixtures/agy/capture.ts ~/.local/share/tecbot-agy` | 0 | `capture PASS: owner listing unchanged (58 files); normalized fixtures written` |
| 2b | `git diff --exit-code test/herdr/fixtures/agy` | 0 | (empty) |
| 2c | `git status --porcelain` | 0 | (empty) |
| 3 | `grep -rnE "/Users/\|/home/\|\.local/share" src/ test/herdr/fixtures/agy/` | 1 | (no matches) |

#### Capture result

**No diff.**

Rerunning `bun test/herdr/fixtures/agy/capture.ts ~/.local/share/tecbot-agy` exited `0` with `capture PASS: owner listing unchanged (58 files); normalized fixtures written` (all 58 files under `~/.local/share/tecbot-agy` had identical paths, sizes, and mtimes before and after). Both `test/herdr/fixtures/agy/expected.json` and `test/herdr/fixtures/agy/source.json` matched the committed files byte-for-byte (`git diff --exit-code test/herdr/fixtures/agy` exited `0` with no output; `git status --porcelain` exited `0` empty). All four owner source SHA-256 digests remain unchanged since the 2026-12-07 capture.

#### Findings

##### 1. Minor (security): `installGuard` does not `lstat`-check `<git-common-dir>/info` before traversing it for `exclude`

- **Location:** `src/herdr/agy/guard.ts:58-62`
- **Evidence:**
  ```ts
  const exclude = join(common.stdout, "info", "exclude"); file = exclude;
  mkdirSync(dirname(exclude), { recursive: true });
  const text = destination(exclude) ? readFileSync(exclude, "utf8") : "";
  const entry = `${guardFiles.directory}/`;
  if (!text.split("\n").includes(entry)) appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
  ```
  Commit `e19cb07` guards the final file component (`exclude`) with `destination(exclude)` (`lstatSync`), but never validates its parent directory `dirname(exclude)` (`<git-common-dir>/info`). If `<git-common-dir>/info` is a symlink pointing to an existing directory outside the Git directory:
  1. `mkdirSync(dirname(exclude), { recursive: true })` follows the symlink, sees a directory, and succeeds without error.
  2. `destination(exclude)` calls `lstatSync("<common>/info/exclude")`, which by POSIX semantics dereferences intermediate directory symlinks (`info`) and only refrains from dereferencing the final component (`exclude`). If `<outside>/exclude` is absent (`ENOENT`) or a regular file, `destination(exclude)` accepts it.
  3. `appendFileSync(exclude, ...)` then creates or appends `.agents/\n` to `<outside>/exclude`, writing outside the Git directory.
  (This mirrors round 1 finding 1, where both `.agents` and the files inside it required `lstat` checks. Rated minor rather than major because `.git/info` is not trackable in a Git tree and requires prior write access to `.git/`.)
- **Smallest fix:**
  Validate the `info` directory with `destination(infoDir, true)` before `mkdirSync(infoDir, { recursive: true })` (setting `file = infoDir` during that check, then `file = exclude` before `destination(exclude)`). Add a test in `test/herdr/agy-preparation.test.ts` where `.git/info` is symlinked to an outside directory and assert refusal without creating or modifying `<outside>/exclude`.

##### 2. Minor: `installGuard` creates `.agents/` and writes `.agents/hooks.json` before validating `.git/info/exclude`

- **Location:** `src/herdr/agy/guard.ts:51-60` and `test/herdr/agy-preparation.test.ts:134-147`
- **Evidence:**
  `installGuard` preflights `.agents`, `.agents/hooks.json`, and `.agents/tecbot-guard.json` at lines 45-50 before any write, so those refusals leave the scratch root snapshot completely unchanged (`test/herdr/agy-preparation.test.ts:178-201`). By contrast, `exclude` validation runs at line 60, *after* `copy-hooks` (lines 52-53: `mkdirSync(directory, { recursive: true }); copyFileSync(source, hooks);`). When `.git/info/exclude` is a symlink, dangling symlink, or directory, `installGuard` refuses at step `"exclude"` without writing through the symlink and without writing `tecbot-guard.json`, **but it has already created `<worktree>/.agents` and copied `<worktree>/.agents/hooks.json`**, leaving an unexcluded file in the worktree. Accordingly, `test/herdr/agy-preparation.test.ts:134-147` checks only that the outside target is untouched and `tecbot-guard.json` is absent, not that the root snapshot is unchanged.
  (This preserves K3's strict step order and "no later write", but does not refuse an unsafe `.git/info/exclude` before any write.)
- **Smallest fix:**
  Resolve `common` and preflight `destination(dirname(exclude), true)` and `destination(exclude)` before line 51 (`copy-hooks`), keeping the `mkdirSync(dirname(exclude))` and `appendFileSync(exclude, ...)` write in the `exclude` step after `copy-hooks` (matching how `existing-state` preflights `tecbot-guard.json` before `copy-hooks` while writing it later in `guard-state`). Update `refuses unsafe exclude` in `test/herdr/agy-preparation.test.ts:134-147` to assert `expect(snapshot(f.root)).toEqual(before)`.

##### 3. Nit: `guard-source` refusal loop omits `symlink-hooks`

- **Location:** `test/herdr/agy-preparation.test.ts:169-177`
- **Evidence:**
  The `guard-source` test loop exercises `missing-script`, `nonexecutable`, `missing-hooks`, `directory-script`, `symlink-script`, and `directory-hooks`, omitting `symlink-hooks`. `installGuard` checks `source` through the same `regular(source)` helper (`src/herdr/agy/guard.ts:40`), so symlinked source `hooks.json` is rejected in code, just not explicitly asserted in the loop.
- **Smallest fix:**
  Add `"symlink-hooks"` to the `guard-source` test array at `test/herdr/agy-preparation.test.ts:169`.

#### What was verified clean

- **K1 (`src/herdr/agy/policy.ts`, `test/herdr/agy-preparation.test.ts:261-314`):** Typed policy data matches the captured filtered settings byte-for-byte; `isTecbotKey` is case-insensitive (`/^tecbot/i`); `guardFiles`, `guardState`, and all five `TECBOT_AGY_` environment variables live only in `policy.ts`. The compiler-scanner literal check (`ts.createScanner` via `typescript/unstable/ast`) properly skips comments, handles division vs. regex rescanning (including after control parens), and rescans template middle/tail tokens with nested `{}` depth.
- **K2 (`src/herdr/agy/settings.ts`):** Refuses empty or non-absolute `home` before writes; resolves `worktree` with `realpathSync`; preserves `trustedWorkspaces` order and deduplicates `worktree`; substitutes `<HOME>` literally via replacer callback (immune to `$&` metacharacters); rejects `tecbot`-prefixed keys on both `policy` and emitted `settings`; creates missing parent directories; writes via `{ flag: "wx" }` temp file in the target directory + `renameSync` (which replaces rather than follows a symlink at `input.file`) and cleans up temp files in `finally` without disturbing existing files on failure.
- **K3 worktree destinations and sources (`src/herdr/agy/guard.ts:11-50`):** `regular()` and `destination()` use `lstatSync` and treat only `ENOENT` as absent. Symlinked or nonregular `<guardDir>/agy-guard.py`, `<guardDir>/hooks.json`, `<worktree>/.agents`, `<worktree>/.agents/hooks.json` (including dangling), and `<worktree>/.agents/tecbot-guard.json` (including dangling) are all refused before any write. Tracked `.agents` (`git ls-files`) and differing regular `hooks.json` are refused before any write. Git invocations go strictly through `src/core/git.ts`; no new process site was added.
- **K4 (`src/herdr/agy/guard.ts:73-93`):** Strictly read-only; validates all five paths (`.agents`, `hooks.json` + SHA-256, `tecbot-guard.json` + exact `guardState(autoApprove)` bytes, `settingsFile` + JSON object without `tecbot` keys, and executable `agy-guard.py`) with `lstatSync` and reports the first failing file.
- **K5, K6, F1-F4:** No guard engine, allowlist copy, guard payload/decision fixture, or private path exists in `src/` or `test/herdr/fixtures/agy/`. `src/herdr/agy/index.ts` exports exactly `writeAgySettings`, `installGuard`, and `checkGuard`. `source.json` contains only the four 64-hex SHA-256 digests with no capture date.
- **Commit `e19cb07` tests and mutation:** The 5 new tests in `test/herdr/agy-preparation.test.ts:134-158` genuinely exercise symlinked, dangling, directory, regular (unterminated prior line, idempotent), and missing `.git/info/exclude`. The recorded mutation (restoring `existsSync` in `guard.ts:60`) is real and directly targets the exact bug fixed by `e19cb07`, causing all three `refuses unsafe exclude` tests to fail by assertion.
- **Round 1 fixes in `53a768a` vs. verification report:** All five findings listed in `docs/project/verification/2026-12-08-tc-0006-1-radiant-harness-adapters.md` (lines 383-390 and 583-590) match `git show 53a768a` and remain intact at `106ba07`:
  1. `destination()` `lstat` preflight for `.agents`, `hooks.json`, and `tecbot-guard.json` plus 5 symlink / 3 nonregular snapshot tests.
  2. Fixture scan test rejecting `/private/`, `/var/folders/`, `/Users/`, `/home/`, `.local/share`, `dmz-agy-capture-`, and non-digest metadata in `source.json`.
  3. `ts.createScanner`-based `policyLiterals()` with division/regex/comment/template tokenizer test.
  4. Deduplicated error path prefixes in `guard.ts` with exact-message assertions.
  5. Static `mkdirSync`, removed unused `.agents-marker`, `/var/folders/` check in `capture.ts`, and `Revision 0.16` grouped before `## Feito` in `docs/project/PLAN.md:39`.

#### What could not be verified

- **Live runtime reproduction of findings 1 and 2 via `bun -e`:** Attempting to run an inline `bun -e` reproduction in `/tmp` was blocked by this session's `agy-guard` hook because the command string referenced `.agents/` (which the guard blocks by policy). Both findings are established directly from `src/herdr/agy/guard.ts:51-62` and `test/herdr/agy-preparation.test.ts:134-147` by static control-flow and POSIX `mkdir`/`lstat`/`open` semantics.
- **Full `DEMERZEL_RADIANT_ROOT=... bun run check` and `bun run test:core`:** Not in the verification brief's command list and not run here (already recorded green on CI `48091895564` for PR #78).
- **Round 2 critique text:** As noted in the orchestrator acceptance record, the original round 2 review text was not retained; this verification independently audited `53a768a` and `e19cb07` directly against the contract and report.
