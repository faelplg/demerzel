# #89 guard exclude preflight

Status: local verification passed; independent critique and CI pending.

Fixes [faelplg/demerzel#89](https://github.com/faelplg/demerzel/issues/89), the three findings of the TC-0006 unit 1 independent verifier of 2026-12-09, recorded in `2026-12-08-tc-0006-1-radiant-harness-adapters.md`. The work stays inside the unit 1 boundary of TC-0006: `src/herdr/agy/`, `test/herdr/` and this report. Built by the orchestrator (`claude-code`, model `claude-opus-5-5`), test first. Entry commit: `106ba07`.

## Changed

`installGuard` (`src/herdr/agy/guard.ts`) gains an `existing-exclude` step after `existing-state` and before `copy-hooks`. The step resolves the common Git directory and checks, with `lstat`, that `<common>/info` is a real directory or absent and that `<common>/info/exclude` is a regular file or absent. `lstat` follows a symlinked parent, so `info` is checked before `exclude`. The `exclude` step keeps its writes and their order: it creates `info` only when it was absent, then appends `.agents/` once. Every refusal now happens before any write.

The only behavior change outside a refusal is the step name of an unsafe `exclude`: `existing-exclude` instead of `exclude`. Nothing calls `installGuard` yet; unit 2 is its first caller.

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
| `.git/info` symlinked to an outside directory | `{"ok":true}`, `.agents/` appended to `<outside>/exclude` | `existing-exclude`: `<repo>/.git/info: expected a real directory, not a symlink`; nothing written outside |
| `.git/info/exclude` symlinked | Refused at `exclude`, `.agents/hooks.json` left, `git status` `?? .agents/` | `existing-exclude`: `<repo>/.git/info/exclude: expected a regular file, not a symlink`; no `.agents`, `git status` empty |

## Verification evidence

| Command | Exit | Result |
| --- | --- | --- |
| `bun test test/herdr/agy-preparation.test.ts` | 0 | 63 pass, 0 fail |
| `bun run typecheck` | 0 | No errors |
| `DEMERZEL_RADIANT_ROOT=<radiant checkout at the pin> bun run check` | 0 | Typecheck, 246 core tests without `python3`, 457 herdr, CLI and Radiant tests; 0 failures |

## Remaining limitations

- The common Git directory itself, and the path above it, are trusted as Git reports them. A symlinked `.git` above `info` is not refused.
- A check-then-write race remains between the preflight and the writes, as for the other destinations. Only a process that can already write the worktree or the Git directory can exploit it.
- Spec 2.5 describes `installGuard` without its destination checks, as it did after the round 1 fixes. This change keeps the Spec untouched rather than taking a Spec revision number that the proposed TC-0007 already reserves.
