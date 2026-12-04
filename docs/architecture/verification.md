# Issue #72 local verification

Date: 2026-12-04. Source baseline: `de1d2eb`, branch `feat/72-architecture-model`.
Authorization: the owner's task file `prompt-dmz72.md` and its final architecture
model spec, AC1-AC10. No push or PR is authorized. The task is a local model,
documentation and CI delivery; product runtime changes are excluded.

Process: Radiant `skills/radiant-cycle/SKILL.md` version 0.1.6, at project pin
`93d61c0e1f39025e55cc10049cc82c9854c04434`. The project validator passed before
implementation. Independent deterministic tools check syntax, palette provenance,
contrast, drift decisions and derived text. Author inspection of screenshots is
not independent visual acceptance.

## Acceptance evidence

| Criterion | Local result | Evidence |
| --- | --- | --- |
| AC1 | Pass | `model.c4` validates with LikeC4 1.61.1; generated shared specification and config are byte-identical to the pinned standard |
| AC2 | Pass | Nine views: context `index`, `containers`, `core_components`, six dynamic views; exported parent systems are dashed boundary/15%; external labels and outlines checked |
| AC3 | Pass | UC-DMZ-01 through UC-DMZ-06, 68 steps in JSON flow order, zero untyped steps; a removed step kind is rejected by `check-model.ts` |
| AC4 | Pass | README state-provenance table links CLI render, Core status/observe, TaskView and task types; ADR-0001 records shared theme consumption |
| AC5 | Pass | Root AGENTS.md points to `docs/architecture/`, requires UC citations and same-PR model updates, and documents reasoned skip trailers |
| AC6 | Pass | Executable drift test covers every mapped tree, mapped+architecture, docs-only, unmapped, valid skip, missing/empty reason, body-text spoof, net unmapped change, rename and unavailable history |
| AC7 | Pass locally | Upstream JSON-to-text generator produced `generated/text-alternatives.md`; checking passes, unchanged regeneration is byte-identical, a stale disposable copy fails; contrast reports 44 PASS, 0 FAIL; review exporter adds keys and verifies opacity |
| AC8 | Pending Cdo | Local renders are available for routing inspection; author inspection corrected a solid enclosing system boundary and crowded resume labels. Cdo must check every label and endpoint |
| AC9 | Pending | No Cdo review, Rafael screenshot approval, PR or merge has occurred |
| AC10 | Pass | Existing `bun run check`: typecheck; 245 core tests and 341 backend/CLI/Radiant tests; zero failures |

## Commands and observed output

All commands run from the worktree root. The two supplied checkout paths are
local prerequisites, not machine paths embedded in the implementation.

```sh
DEMERZEL_RADIANT_ROOT=/private/tmp/demerzel72-pins/radiant bun run check
# exit 0: tsc --noEmit; 245 pass, 0 fail; 341 pass, 0 fail

npx likec4@1.61.1 validate docs/architecture
# exit 0: Valid (2 files)

npx likec4@1.61.1 export json --pretty --skip-layout
# exit 0: three uniquely named projects, two source files; no duplicate warning
# demerzel-current contains the nine populated views; other projects are empty

test -d docs/architecture && test -d docs/architecture/generated
grep -F 'docs/architecture/' AGENTS.md
grep -E 'UC-DMZ-0[1-6]' -r docs/architecture >/dev/null
test -x .github/tests/architecture-drift.test.sh && .github/tests/architecture-drift.test.sh
# exit 0 for every command; 15 drift scenarios pass

ARCHITECTURE_SYSTEMS_ROOT=/private/tmp/demerzel72-pins/architecture-systems \
  .github/tests/architecture-theme.test.sh
# exit 0: valid copy; rejects changed bytes, extra file, dirty checkout, wrong pin

ARCHITECTURE_SYSTEMS_ROOT=/private/tmp/demerzel72-pins/architecture-systems \
  bun docs/architecture/tools/verify-theme.ts
# exit 0: clean pin, identical bytes; Rows: 44 PASS: 44 FAIL: 0

ARCHITECTURE_SYSTEMS_ROOT=/private/tmp/demerzel72-pins/architecture-systems \
  docs/architecture/tools/text-alternatives.sh --check
# exit 0: six use cases and 68 typed steps; text alternatives current

git diff --check
# exit 0
```

Additional negative probes used disposable copies under `/private/tmp`: append a
line to the generated alternative, then run the normal text check (exit 1 with
a diff); remove a dynamic edge's kind from exported JSON, then run the normal
semantic checker (exit 1 naming the untyped step). SHA256 before and after
unchanged regeneration matched.

## Review artifacts and exact export command

```sh
ARCHITECTURE_SYSTEMS_ROOT=/private/tmp/demerzel72-pins/architecture-systems \
  npx --yes --package=likec4@1.61.1 -c \
  'node docs/architecture/tools/export-png.mjs /private/tmp/dmz72-review'
```

The exporter renders all nine real views in dark mode with full element notation,
appends the generated relationship key outside the diagram, flattens to the
shared canvas, reopens every PNG and checks full opacity. `review.html` places
each diagram next to its generated text alternative and legend. The optional
second argument after the output directory is a stable view ID for refreshing
one screenshot. These local files are review artifacts, not committed model
copies. LikeC4 logs warnings about optional `@likec4/core` optimizeDeps aliases
in its npx installation; they did not prevent rendering.

## Changed files and boundaries

- `docs/architecture/model.c4`, README, ADR-0001 and this verification report.
- `docs/architecture/.architecture-systems.json`, generated `theme/` files and
  `generated/text-alternatives.md`.
- `docs/architecture/customization.tsx`, `renderer.css` and `tools/` for pinned
  theme checks, semantic export checks, text regeneration and review export.
- Root LikeC4 project/app configs, export ignores and AGENTS.md pointer.
- `.github/scripts/architecture-drift.ts`, two executable architecture tests and
  `.github/workflows/architecture-drift.yml`.

No `src/`, dependency manifest, lockfile or existing check workflow changes.
The new PR workflow uses read-only contents permission, SHA-pinned actions,
credential-free checkouts and the manifest's architecture-systems revision.
Hosted CI has not run because this delivery explicitly excludes push and PR.
The later #33 spec citation outcome and agent probe are not measured here.

Local implementation and automated verification are complete. Full acceptance
remains pending AC8/AC9; Cdo review and Rafael approval are the next gates before
Rafael merges. This report does not authorize publishing or merging.
