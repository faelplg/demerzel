# #89 guard exclude preflight

Status: independent critique PASS (Gemini 4 Neon High, 2026-12-09); its findings fixed in round 2; the Copilot review fixed in round 3. Merged in #91 as `99b272e` with green CI on both runners ([run](https://github.com/faelplg/demerzel/actions/runs/48371451301)) and the architecture check. Closes #89.

Fixes [faelplg/demerzel#89](https://github.com/faelplg/demerzel/issues/89), the three findings of the TC-0006 unit 1 independent verifier of 2026-12-09, recorded in `2026-12-08-tc-0006-1-radiant-harness-adapters.md`. The work stays inside the unit 1 boundary of TC-0006: `src/herdr/agy/`, `test/herdr/` and this report. Built by the orchestrator (`claude-code`, model `claude-opus-5-5`), test first. Entry commit: `106ba07`.

## Changed

`installGuard` (`src/herdr/agy/guard.ts`) gains an `existing-exclude` step after `existing-state` and before `copy-hooks`. The step resolves the common Git directory and checks, with `lstat`, that `<common>/info` is a real directory or absent and that `<common>/info/exclude` is a regular file or absent. `lstat` follows a symlinked parent, so `info` is checked before `exclude`. The `exclude` step keeps its writes and their order: it creates `info` only when it was absent, then appends `.agents/` once. Every pre-install refusal now happens before any write; only a write failure or the final `git status` check can still refuse after a write, as K3 allows.

The only observable change to an existing refusal is its step: an unsafe `exclude` and a failed common directory lookup now refuse at `existing-exclude` instead of `exclude`. After round 2, a lookup failure names the worktree and a failure to create `info` names `info`. Nothing calls `installGuard` yet; unit 2 is its first caller.

## Tests

In `test/herdr/agy-preparation.test.ts`:

| Test | Change |
| --- | --- |
| `refuses unsafe git info symlink/dangling/file before writes; catches exclude writes outside the Git directory` | New. Exact refusal at `existing-exclude` on `<common>/info`, and the whole scratch root unchanged, including the outside directory |
| `refuses unsafe exclude symlink/dangling/directory; catches writes through a linked or nonregular git exclude` | Existing. Now expects `existing-exclude` and the whole scratch root unchanged, instead of checking only the outside target and the flag |
| `refuses symlink-hooks before writes; catches unchecked guard sources` | New case in the existing `guard-source` loop |
| `stops at destination and exclude failures before flag writes; catches out-of-order installation` | Existing. An `exclude` directory now fails at `existing-exclude`, and `.agents` must not exist |

Red run on the entry code with the new tests: 7 failed by assertion, 56 passed. The `info` symlink case returned `{"ok":true,...}`, the `info` dangling and file cases failed late at `exclude` with `EEXIST`, and the `exclude` cases failed at `exclude` instead of `existing-exclude`. `symlink-hooks` passed on the entry code: the code already refused it, so it is a characterization test, proved by mutation M3.

## Mutations

Each mutation was applied to the fixed `guard.ts`, the agy test file was run, and the file was restored byte for byte.

| Mutation | Result |
| --- | --- |
| M1, `info` unchecked (`infoExists = true`) | Exit 1, 4 failed: the three `git info` cases, and `installs with missing exclude idempotently`, which needs the `info` creation |
| M2, the `existing-exclude` preflight moved after `copy-hooks` | Exit 1, 7 failed: the three `exclude` cases, the three `git info` cases and the ordered-failure test, all on the root snapshot or `.agents` existing |
| M3, source `hooks.json` unchecked | Exit 1, 3 failed: `missing-hooks`, `directory-hooks` and `symlink-hooks` |

## End-to-end reproduction

The orchestrator's reproduction script from the verifier record, rerun against the fixed code on scratch repositories under `/tmp`:

| Case | Entry code `106ba07` | Fixed |
| --- | --- | --- |
| `.git/info` symlinked to an outside directory | `{"ok":true}`, `.agents/` appended to `<outside>/exclude` | `existing-exclude`: `<repo>/.git/info: expected a real directory, found a symlink`; nothing written outside |
| `.git/info/exclude` symlinked | Refused at `exclude`, `.agents/hooks.json` left, `git status` `?? .agents/` | `existing-exclude`: `<repo>/.git/info/exclude: expected a regular file, found a symlink`; no `.agents`, `git status` empty |

## Verification evidence

| Command | Exit | Result |
| --- | --- | --- |
| `bun test test/herdr/agy-preparation.test.ts` | 0 | 67 pass, 0 fail (63 after round 1) |
| `bun run typecheck` | 0 | No errors |
| `DEMERZEL_RADIANT_ROOT=<radiant checkout at the pin> bun run check` | 0 | Typecheck, 246 core tests without `python3`, 461 herdr, CLI and Radiant tests (457 after round 1); 0 failures |

## Independent critique - 2026-12-09

`radiant-verifier` on agy 1.5.27 with `gemini-4-neon-high`, a vendor other than the builder's, in a clean worktree at the PR head `6f2afbf`, started from the brief `~/.local/share/tecbot/inbox/dmz-91-crit.md` in a tab of herdr `lab`. The owner approved each command it ran outside the sandbox. It ran the agy tests (63 pass) and the typecheck, read the diff, issue #89, K3 and the verifier record, and checked the red run and the mutations statically against `106ba07`. It did not run `bun run check` or the mutations itself, since the brief kept the worktree read-only.

Verdict: PASS, with 0 blocker, 0 major, 1 minor and 2 nits. It verified clean: every pre-install refusal before `copy-hooks`; no path that follows a link or writes outside the worktree or the Git directory; the `infoExists` and `excludeExists` states for an absent `info`, an absent `exclude`, a linked worktree and a second install; the step and file attribution of each tested refusal; the tests' names, red reasons and mutations; and the three remaining limitations below.

| Finding | Response (round 2) |
| --- | --- |
| Minor: a real `info` with no `exclude` was untested, so reading `exclude` whenever `info` exists would pass all tests | Fixed. New `missing-file` case in the idempotent install loop; mutation M4 catches it |
| Nit: a common directory lookup failure named `<worktree>/.agents`, and a failure to create `info` named `info/exclude` | Fixed in `guard.ts`. New tests for both, red on round 1 by the wrong prefix |
| Nit: two report sentences overstated, and no test covered a write-phase `exclude` failure | Fixed. The sentences above now say pre-install refusal and name both step changes; a new test stops at a read-only `exclude` before the flag |

## Round 2

| Test | Change |
| --- | --- |
| `installs with missing-file exclude idempotently; catches lost creation or newline preservation` | New case: `info` kept, `exclude` removed. Passed on round 1 (a characterization test), proved by M4 |
| `refuses a common Git directory lookup failure before writes, naming the worktree; catches late or misattributed lookup errors` | New. A `git` shim fails `rev-parse`; exact refusal at `existing-exclude` naming the worktree, scratch root unchanged. Red on round 1 |
| `stops at an exclude write failure before the flag, naming the exclude; catches writes after a failed exclude` | New. Read-only `exclude`; refusal at `exclude` naming it, no flag. Passed on round 1, proved by M5 |
| `names the info directory when creating it fails; catches misattributed mkdir errors` | New. `info` absent and `.git` read-only; refusal at `exclude` naming `info`, no flag. Red on round 1 |

| Mutation | Result |
| --- | --- |
| M4, `exclude` read whenever `info` exists (`infoExists ? readFileSync`) | Exit 1, 1 failed: `missing-file` |
| M5, `file = info` where `file = exclude` is set (preflight and write) | Exit 1, 5 failed: the three unsafe `exclude` cases, the write failure test and the ordered-failure test |

## Round 3 - Copilot review

Copilot noted that a regular file at `<common>/info` was refused as `expected a real directory, not a symlink`, and a directory at `exclude` as `expected a regular file, not a symlink`: one message for every wrong type. Every refusal in `guard.ts` (`regular`, `destination` and `checkGuard`) now names what `lstat` found: `expected <a real directory | a regular file>, found <a symlink | a directory | a regular file | another file type>`.

The unsafe `exclude` and `git info` tests now expect the type each case creates. Red on round 2: all 6 failed on the old wording. Mutation M6, `found` always returning `a symlink`: exit 1, 2 failed, the `exclude` directory and the `info` file.

## Remaining limitations

- The common Git directory itself, and the path above it, are trusted as Git reports them. A symlinked `.git` above `info` is not refused.
- A check-then-write race remains between the preflight and the writes, as for the other destinations. Only a process that can already write the worktree or the Git directory can exploit it.
- Spec 2.5 describes `installGuard` without its destination checks, as it did after the round 1 fixes. This change keeps the Spec untouched rather than taking a Spec revision number that the proposed TC-0007 already reserves.
