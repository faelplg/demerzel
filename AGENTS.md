<!-- radiant:begin -->
# Project guidance

This project uses Radiant. Locate its checkout through the user's global
bootstrap and read there the README of the adapter for the harness in use, in
`adapters/<harness>/`, to validate the revision and load the Core. If the
pointer is missing, set it up before running under Radiant. Anyone who does
not use Radiant follows only the local commands and rules below. In harnesses
that read another instructions file, that file holds only an import of this
map; in Claude Code, `CLAUDE.md` with the line `@AGENTS.md`.

The state map and the chosen commit are in `.radiant.json` at this root. Read
the artifacts the task needs and the contract pointer given in the map. This
product's rules and commands belong to the local context indicated there.
Read the `engineering_profile` at `docs/project/ENGINEERING-PROFILE.md`
together with the Baseline and its selected stack pack in the pinned Radiant
checkout before starting a Build.

Stack: Bun 1.4.2 ou acima e TypeScript estrito, sem dependências de runtime.
Comandos, da raiz:

- `bun install --frozen-lockfile`: instala as dependências de desenvolvimento
  fixadas no `bun.lock`.
- `DEMERZEL_RADIANT_ROOT=<checkout Radiant no pin> bun run check`: checagem
  de tipos, a suíte do núcleo sem `python3`, os testes do backend herdr, os do
  CLI e os da integração Radiant. Precisa de `python3` 3.9 ou acima e de um
  checkout limpo de `faelplg/radiant` no `radiant_revision` do
  `.radiant.json`; sem ele, os testes da integração falham com a instrução.
  Todo incremento termina com ele passando.
- `bun run test:core`: a suíte de `test/core/` num `PATH` só com `git` e
  `bun`, sem `python3`.
- `bun run typecheck` e `bun test`: a checagem de tipos e todos os testes com
  o `PATH` normal. Os testes do backend herdr usam um `herdr` falso no `PATH`.
- `DEMERZEL_RADIANT_ROOT=<Radiant checkout at the pin> bun run scenario:herdr`:
  the scenario against the real herdr, on an isolated server the script
  starts and stops, with no model harness. Outside `check`.
- `DEMERZEL_SMOKE_REPO=<throwaway repository> DEMERZEL_RADIANT_ROOT=<Radiant checkout at the pin> bun run smoke:herdr`:
  the smoke with real harnesses, run by the orchestrator with the owner
  present. It spends model usage. Outside `check`. `README.md` lists its
  optional variables, including `DEMERZEL_SMOKE_HARNESSES` and the
  `DEMERZEL_SMOKE_CONFIG` file an agy run needs.
- `./src/cli.ts <command>`: run `demerzel` without installing it; `--version`, `dispatch`, `resume`, `status`, `units`, `wait`, `collect`, `close` and `doctor`.

Cada teste nomeia o comportamento que protege e a regressão que o faria
falhar, como pede a Spec, seção 7.

A decisão que origina este produto é o ADR-0002 do Radiant
(`docs/adrs/ADR-0002-backend-dispatch-demerzel.md` no checkout indicado pelo
pin), substituído em parte pelo ADR-0003. Papel e fronteiras estão no Frame,
em `docs/project/FRAME.md`.

A arquitetura atual está em `docs/architecture/`. Leia o modelo e seus casos
`UC-DMZ-nn` antes de especificar ou alterar comportamento, cite esses IDs em
Specs e issues e atualize o modelo no mesmo PR da mudança que o afeta.
O check de drift cobre `src/cli.ts`, `src/cli/`, `src/core/`, `src/herdr/` e
`src/radiant/`. Para uma mudança sem impacto arquitetural, um commit do PR pode
trazer o trailer `Architecture-Drift: skip - <motivo não vazio>`, separado do
corpo por uma linha em branco. Exemplo: `Architecture-Drift: skip - comments only`.
Sem motivo, ou fora dos trailers do commit, a exceção não vale. O trailer
vale para o PR inteiro: um único commit com ele isenta do check de drift todas
as mudanças mapeadas do PR, inclusive as de outros commits. Use-o só quando
nenhum commit do PR afeta a arquitetura. Validação,
tema fixado, alternativas de texto e export de PNG estão documentados ali.
<!-- radiant:end -->
