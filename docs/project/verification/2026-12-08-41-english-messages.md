# Verification for English CLI and core messages

2026-12-08, [faelplg/demerzel#41](https://github.com/faelplg/demerzel/issues/41),
Spec 0.24, Plan 0.19. The comparison baseline is local `origin/main`
at `3298791`. The Radiant checkout was clean at
`18e9b251e2d2816dc35bba8f317d90c26f2b413f`.

## Acceptance coverage

- AC1 runs the CLI executable and compares the complete English text and JSON
  refusals for an invalid option, an unknown command and an omitted command.
- AC2 exercises a missing configuration through dispatch's Radiant-root
  diagnostic and checks all six top-level config validation messages in
  text and JSON.
- AC3 checks the English Radiant refusal text using local consumer fixtures,
  the pinned validators and a fake backend. For pin mismatch it compares
  the complete refusal, including the verbatim `HOLD:` line.
- AC4 uses the existing TypeScript dev dependency to visit string literals
  and template fragments, including strings inside interpolations. It
  checks normalized text for Portuguese accented letters and a short list
  of common Portuguese message terms. It reports source paths and literal
  line numbers. Comments and regex literals are outside the scan. The
  allowlist is empty.
- AC5 updates message expectations and the Spec's output examples and
  labels.
- AC6 pins 34 refusal codes from 51 literal sites on main. Executable tests
  compare JSON envelope keys for each command in both success and refusal
  paths and compare the refusal object's keys. `--version` retains its
  plain package version output.

Demerzel owns the translated text. It still quotes validator and backend
diagnostics and displays report contents as supplied. A Git diagnostic
can follow the caller's locale, as observed in the worktree discard test.

## Acceptance mutations

Each filtered command passed before its mutation. Each mutation ran in the
worktree and returned exit 1 on the named test's assertion. After each run,
the restored file matched its original SHA-256, and the binary Git diff and
porcelain status matched the pre-mutation worktree.

| AC | Deliberate regression | Command | Failing test | Restore and status |
| --- | --- | --- | --- | --- |
| AC1 | `src/cli/args.ts:114` restored `comando desconhecido:` | `bun test test/cli.test.ts -t 'AC1 English usage.*bogus'` | AC1 English usage for ["bogus"] in text and JSON | Restored, no mutation delta |
| AC2 | `src/core/config.ts:27` restored `não é JSON válido` | `bun test test/cli.test.ts -t AC2` | AC2 missing, malformed and unknown-key config diagnostics are English | Restored, no mutation delta |
| AC3 | `src/radiant/validators.ts:75` restored `o gate de pin do Radiant não passou:` | `DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant bun test test/radiant/refusals.test.ts -t 'AC3 pin-mismatch'` | AC3 pin-mismatch quotes the gate with an English message and next step | Restored, no mutation delta |
| AC4 | `src/cli/text.ts:41` planted `"erro interno"` inside a template interpolation | `bun test test/radiant/source-contract.test.ts -t AC4` | AC4 source string and template literals contain no Portuguese message text | Restored, no mutation delta |
| AC6 | `src/radiant/validators.ts:75` changed `pin-mismatch` to `pin-invalid` | `bun test test/radiant/source-contract.test.ts -t AC6` | AC6 refusal producers keep the full set of main's codes | Restored, no mutation delta |
| AC6 | `src/cli/run.ts:20` serialized the `tasks` key as `items` | `bun test test/cli.test.ts -t 'AC6 status'` | AC6 status keeps its main JSON refusal envelope | Restored, no mutation delta |

## Final test gates

Both test runs used
`DEMERZEL_RADIANT_ROOT=/Users/fael/workspaces/github/faelplg/radiant`.
The Radiant checkout was clean at the same pin after verification.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun install --frozen-lockfile` | 0 | Installed the locked development dependencies. |
| `bun run typecheck` | 0 | Passed. |
| `bun test` | 0 | 690 passed, 0 failed across 32 files. |
| `bun run check` | 0 | Typecheck passed, 245 core tests passed without Python, and 445 herdr, CLI and Radiant tests passed. Zero failures. |
| `git diff --check` | 0 | Passed. |
