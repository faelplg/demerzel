# ADR-0001: Consume a verified copy of the shared Demerzel theme

- Status: accepted for this implementation by the task handoff
- Date: 2026-12-04
- Decision owner: Rafael Goulart; consumption mechanism selected by Tecbot
- Tracking: [demerzel#72](https://github.com/faelplg/demerzel/issues/72)

## Context and problem

Demerzel needs a current-state model beside its source without maintaining a
second notation or palette. Its runtime has no dependencies; adding LikeC4 to
the development manifest needs a separate project decision.

## Decision drivers

Reproducible offline theme inputs, reviewable provenance, no runtime change,
shared accessibility checks, and model-derived text alternatives.

## Considered options

- Add a package dependency or submodule.
- Fetch the theme implicitly on every render.
- Vendor a byte-identical generated theme with an explicit pin and verification.

## Decision outcome

Use the verified-copy option. `.architecture-systems.json` records revision
`f79b9824f75ced2131cab659432e3db4e91732cf` and every consumed generated file.
`theme/` holds those files unchanged. The product config extends its generated
config. `model.c4` uses only its kinds and relationship types. No product palette
is defined. Changes to generated files come from the upstream generator and a
reviewed pin update, never from hand edits.

Use `npx likec4@1.61.1` without adding dependencies to `package.json` or
`bun.lock`. Verification requires a clean architecture-systems checkout at the
pin, compares all consumed bytes, runs upstream contrast, exports actual model
JSON and runs upstream text generation. Text is committed under `generated/`;
checking uses a temporary directory and fails on stale output without changing it.

`customization.tsx` and `renderer.css` adapt the upstream example renderer.
The review exporter adapts its PNG/key-strip pipeline and invokes the upstream
PNG codec from the verified checkout. Renderer colors come from `theme-map.json`.
Core's component boundary is explicitly a container boundary; the system
boundary label is used only for Demerzel with visible containers.

## Consequences

The standard checkout is required for regeneration and review exports. npm may
need network access on the first pinned LikeC4 invocation. Python and Node are
architecture tooling only. Existing product checks and dependency manifests
remain unchanged. Experimental LikeC4 customization requires visual rechecking
on upgrades. Local automated proofs do not replace Cdo review or Rafael's
screenshot approval before merge.

## Links

- [architecture-systems ADR-0001: Use LikeC4](https://github.com/faelplg/architecture-systems/blob/f79b9824f75ced2131cab659432e3db4e91732cf/docs/adr/0001-use-likec4.md)
- [architecture-systems ADR-0002: Hybrid placement](https://github.com/faelplg/architecture-systems/blob/f79b9824f75ced2131cab659432e3db4e91732cf/docs/adr/0002-hybrid-placement.md)
- [Shared legend](https://github.com/faelplg/architecture-systems/blob/f79b9824f75ced2131cab659432e3db4e91732cf/docs/legend.md)
