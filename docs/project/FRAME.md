# Project Frame: Demerzel

Revisão do Frame: 0.5, 2026-12-11
Referência Radiant: 87bb5b3df55c25bcd74590c080c5e396304e7850

O Demerzel nasceu do ADR-0002 do Radiant. Em 2026-10-17 o owner decidiu que
ele continua sendo mecânica de despacho, com um núcleo que não depende do
Radiant e uma integração Radiant como única entrada no primeiro incremento.
Essa decisão foi aceita no Radiant como ADR-0003
(`docs/adrs/ADR-0003-demerzel-independent-core.md` no checkout indicado pelo
pin), que substitui em parte o ADR-0002. O Radiant também é o processo usado
para desenvolver o Demerzel.

## Intenção e participante

Participantes: o owner e a sessão orquestradora, que é a sessão principal com
o humano. O Demerzel é uma ferramenta que o orquestrador chama no lugar da
ferramenta nativa de subagente, e que o humano também pode chamar.

Problema: montar uma subtarefa hoje exige criar worktree e branch, abrir uma
aba, escolher harness e modelo, iniciar o harness e colar contexto e contrato
à mão. O subagente nativo de cada harness evita parte disso, mas prende a
subtarefa ao harness da sessão principal e não deixa a divisão registrada.

Transformação: cada unidade declarada no bloco `radiant-units` de um Task
Contract vira uma sessão do harness roteado, numa aba própria do herdr, com
estado acompanhável e retorno coletável pelo orquestrador.

## Papel

O Demerzel responde: como cada unidade vira uma sessão rodando, e em que
estado ela está?

- Núcleo: modelo interno de tarefa, montador do pedido, backend, registro de
  despachos em `$XDG_STATE_HOME/demerzel/`, por projeto, e supervisão. Recebe
  harness, modelo, esforço, paths e pedido já resolvidos e não conhece
  Radiant.
- Integração Radiant: acha o projeto pelo `.radiant.json`, lê `radiant-units`,
  passa pelo gate de pin com `check_project.py`, roteia pelas regras do
  usuário (`docs/routing.md` do Radiant) e pelos adapters Radiant, e espera o
  Completion report em `.radiant/reports/`.
- O Demerzel não tem julgamento: não divide o trabalho, não escolhe a regra e
  não aceita entregas. Valida e executa a regra escolhida pelo orquestrador; o
  aceite fica com o orquestrador e o verificador.
- Stack: Bun e TypeScript. A interface principal é um CLI não interativo, com
  saída `--json`, códigos `0` (ok), `1` (achados ou estado pendente) e `2`
  (recusa sem efeito), e erros que dizem o que fazer em seguida. O herdr é o
  primeiro backend, atrás de uma interface própria do Demerzel.

## Hipótese e Challenge

Hipótese: um operador externo que lê unidades declaradas no contrato e as
despacha por regras de roteamento torna a delegação entre harnesses mais
barata para o owner do que montá-la à mão, sem tirar do orquestrador e do
humano o aceite e as decisões irreversíveis.

Premissas críticas:

- a unidade carrega o necessário para configurar o subagente, sem contexto
  colado no pedido;
- o herdr expõe o suficiente para lançar e acompanhar a sessão (criar
  worktree, iniciar agente, enviar pedido, ler estado);
- Claude Code e Codex, lançados num terminal, iniciam sem intervenção
  frequente.

Alternativas descartadas: Radiant como runtime de agentes, camada de operação
dentro do Radiant, adotar o firstmate como camada de execução, contrato
inteiro como unidade de despacho e harness ou modelo nomeados no contrato
(ADR-0002); dependência do Radiant espalhada pelo núcleo, núcleo genérico
completo sem uso que o justifique e Demerzel como orquestrador com julgamento
(ADR-0003). A alternativa menor continua disponível: o subagente nativo de
cada harness.

## Menor experimento

Um contrato real com duas unidades independentes num consumidor Radiant real,
uma roteada para Claude Code e outra para Codex, ambas em abas do herdr, com
`collect` devolvendo os dois Completion reports e o orquestrador fazendo o
aceite. A fronteira do núcleo é provada pela suíte do Demerzel, que roda o
fluxo do núcleo com backend falso e sem checkout Radiant no ambiente.

Evidência: registro de despachos, snapshot do herdr, os relatórios, os diffs e
a execução da suíte sem Radiant.

A hipótese é refutada quando:

- despachar custa mais tempo ou atenção do owner do que montar à mão;
- a maioria dos contratos precisa de amendment na divisão;
- o lançamento trava com frequência em prompts de confiança ou autenticação;
- o orquestrador ainda precisa colar contexto no pedido;
- o núcleo precisa de um checkout Radiant para despachar uma tarefa já
  resolvida.

Result, 2026-11-07: TC-0025 in AIKM
([faelplg/aikm#45](https://github.com/faelplg/aikm/pull/45)) dispatched its
three units through Demerzel, and the orchestrator accepted all three. Units 1
and 2 were the experiment's two independent units, dispatched in parallel from
the same base, one on Claude Code and one on Codex. Unit 3 depended on both and
ran on Claude Code after them, beyond what the experiment asks. By condition:

- owner time or attention above setting up by hand: inconclusive by
  measurement, since there was no manual baseline; the owner decided that
  setting up by hand is not worth the attention;
- most contracts need an amendment to the split: inconclusive; this contract
  needed none, and one contract does not decide "most";
- launch often stuck on trust or authentication prompts: not refuted; neither
  appeared, but the Codex update prompt stopped every Codex launch, and
  Demerzel reported it as `blocked` without sending the request, as designed;
- the orchestrator still pastes context into the request: not refuted; each
  request carried only the contract pointer and the unit ID;
- the core needs a Radiant checkout: not refuted; the core suite passed
  without one.

The hypothesis stands. On 2026-11-14 the owner decided that Demerzel continues
to a second increment, ordered in the Plan.

## Harness permission policy

Frame revision 0.5, for
[faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102),
decided with the owner one point at a time on 2026-12-10 and 2026-12-11.
Nothing here applies until the Spec and a Task Contract carry it.

### Inventory, 2026-12-11

Claude Code 2.1.332, Codex 0.175.0, agy 1.5.27, herdr 0.9.5.

- Claude Code: Demerzel passes `--worktree`, `--model`, `--effort` and a
  `--settings` holding only the `WorktreeCreate` hook (Spec 2.5: no
  permission or bypass flags). The effective policy is the owner's Claude
  configuration, which sets no permission mode, no sandbox and one `allow`
  rule. TC-0002 found that a herdr server started from inside a Claude Code
  session passes `CLAUDE_CODE_CHILD_SESSION` to its panes, which turns on
  auto mode in the launched Claude Code, so the effective policy also depends
  on how the herdr server was started.
- Codex: Demerzel passes `--model`, the effort and
  `check_for_update_on_startup=false`. The owner's `~/.codex/config.toml`
  sets no `sandbox_mode` or `approval_policy`, so Codex defaults apply; in
  TC-0002 its automatic approval reviewer let a session leave the sandbox
  twice with no human involved.
- agy: the only harness with an explicit policy. Demerzel writes per-task
  settings with `allow`, `ask` and `deny` lists, installs the owner's guard
  and checks its SHA-256 at launch and `resume`, and passes `--mode plan` to
  read roles. The guard, its shim and about 45 old session settings live
  unversioned in `~/.local/share/tecbot-agy/`, the code names `TECBOT_*`
  variables, the `allow` list mixes other projects' commands, and
  `allowNonWorkspaceAccess` is `true`.
- No harness has a check that a read role writes nothing but its return file.

### Decisions

1. Owner, 2026-12-10: the policy, the guard and their configuration belong to
   Demerzel, versioned in this repository, and apply to every harness it
   launches through each harness's native mechanisms.
2. Owner, 2026-12-11: "safe" means avoiding the risk of removing something,
   of leaking important information, of handling sensitive, private or
   confidential data, and of products that are not reliable or safe for
   their users.
3. Owner, 2026-12-11: the default level is containment. A launched agent
   writes only inside its task worktree and its return file, never touches
   secrets or credentials, and never runs `push`, `sudo` or a recursive
   forced removal. Inside the worktree it works without asking. A read role
   writes only its return file. Network limits and human approval of
   commands are not part of the default, except that agy runs without
   network (decision 12).
4. Owner, 2026-12-11: secrets are unreadable, not only unwritable, because
   the network stays open and a secret an agent can read is a secret it can
   send out. The starting list: `~/.ssh`, `.env*` files except
   `.env.example`, `~/.config/gh`, `~/.aws`, `~/.netrc`, `~/.gnupg`, the
   Keychain, the harnesses' own credential files (`~/.claude`, `~/.codex`,
   `~/.gemini`) and the guard's `.agents/`, plus environment variables that
   carry tokens, which Demerzel clears in every harness's tab as it already
   does for agy. No credential is readable inside an agent's sandbox, so a
   launched agent has no GitHub access of its own: the orchestrator puts the
   issues and pull requests a task needs into its brief, and an agent that
   misses something records it in its return instead of waiting. Amended on
   2026-12-11 after the Frame critique, which showed that a token in the tab
   is a readable secret: a read-only token still exposes private data, and
   one token per project does not scale for the owner.
5. Owner, 2026-12-11: the task worktree shares the main checkout's `.git`, so
   an agent that can commit can also reach shared refs. Inside its worktree
   an agent creates, edits and deletes files freely, and runs Git on its own
   branch (`add`, `commit`, `diff`, `log`, `status`, `restore`, `rebase`).
   Git that changes shared state is blocked, including `stash`, which writes
   the shared `refs/stash`: deleting, forcing or creating other refs
   (`branch -D`, `branch -f`, `update-ref`, tags), `push`, `worktree remove`
   and `prune`, `reflog expire`, `gc --prune` and `git config` changes.
   Amended on 2026-12-11 after the Frame critique: a guard sees only the
   command the agent typed, and a script, alias or Git hook run under it
   escapes it, so shared Git state is protected by the sandbox and the guard
   is a second layer that catches mistakes with a clear reason. The research
   rules out per-path write grants inside the shared `.git`: they hold the
   refs, but a writable `objects` lets a script delete or truncate objects
   other branches use. Each task gets a Git repository of its own instead,
   whose new objects and refs live in it and which reads the main
   repository's objects without being able to write them (Git
   `alternates`). Demerzel brings the branch back at `collect` with
   `--no-tags`, so tags an agent creates stay in its repository. The
   research proved this boundary on all three harnesses; the owner confirms
   it in the Spec, since it replaces the shared worktree Demerzel creates
   today.
6. Owner, 2026-12-11: a read role writes only its return file. The sandbox
   and the harness's permission rules make the worktree read-only except
   that one file; a folder grant does not satisfy this, because a script
   can create a sibling file and remove it before any later check. The
   research found a file-level grant on all three harnesses. The guard
   denies commands that write, such as `git commit`, and `collect` checks
   that nothing else in the worktree changed, as further layers that do not
   replace the file-level grant (amended on 2026-12-11 after the Frame
   critique and review). agy
   plan mode stops being the barrier, and with it the plan approval reply
   ([faelplg/demerzel#100](https://github.com/faelplg/demerzel/issues/100)),
   so a read role runs with no intervention, like a write role.
7. Owner, 2026-12-11: Demerzel sets its policy explicitly at every launch on
   every harness: the policy's permissions, sandbox and guard in Claude
   Code's `--settings`, Codex's sandbox and approval flags, and agy's
   `--settings`. Nothing comes from the owner's personal configuration or
   the herdr server's environment, and every agent's tab gets a clean,
   explicit environment without inherited `CLAUDE_*`, `CODEX_*` or token
   variables, as agy's tab does today. This reverses Spec 2.5, "Demerzel
   adds no permission or bypass flags": Demerzel always passes its policy
   and never passes a bypass flag. The research found that a herdr tab
   inherits the server's environment, that `--env KEY=` only blanks a
   variable, which Claude Code still detects by presence, and that
   `agent start` cannot be wrapped in `env -i`, and proved that an `unset`
   sent to the tab's shell before `agent start` removes the variable from
   the agent's process. It also found that Claude
   Code needs `HOME`, `USER`, `LOGNAME`, `TMPDIR`, `SHELL` and `PATH` to find
   its credential.
8. Owner, 2026-12-11, with a review by Tecbot: the pieces in
   `~/.local/share/tecbot-agy/` and `/tmp/tecbot-agy/` move or go.
   - The guard (`agy-guard.py`, its tests, `hooks.json` and installer)
     becomes Demerzel's guard, versioned and tested here, for every harness.
     It keeps the decision order and the hard denies, and its rules are
     decisions 3 to 6, written so the owner can read and change them.
   - The auto-approve allowlist and its `tecbotAutoApproveAllowlist` flag
     go: under decision 3 nothing inside the worktree waits for approval.
   - `generate-session-settings.sh`, its template and the old
     `session-settings-*.json` go: Demerzel writes per-task settings since
     TC-0006.
   - The `zsh -> /bin/zsh` shim, which agy's sandbox needs because it cannot
     read metadata under `~/.local/share`, stays with an owner: Demerzel
     ensures it before each agy launch, under a path of its own, absorbing
     [faelplg/demerzel#81](https://github.com/faelplg/demerzel/issues/81).
     Research: whether agy's sandbox accepts a path other than
     `/tmp/tecbot-agy/shim/`.
   - The `TECBOT_*` names become `DEMERZEL_*`. Entries for other projects
     leave the shared `allow` list; each project declares its own in its
     `.demerzel.json`.
   - The new guard's log lives in Demerzel's state folder with limited
     retention, and masks or omits tokens and secrets instead of writing
     them.
   - Nothing is removed before its replacement is in force and tested.
     `/tmp/tecbot-agy/` stays whole until then, because the current shim
     lives in it. Before removing `~/.local/share/tecbot-agy/`, confirm that
     Tecbot uses nothing there outside Demerzel.
9. Owner, 2026-12-11: the policy is proved in three layers. Guard tests, a
   table of command, role and expected decision, run in `bun run check` on
   every pull request. `demerzel doctor` shows, per harness, whether the
   installed version has the mechanisms the policy needs, the guard and its
   hash, the agy shim and the cleared variables, and, once decision 11 is
   in force, the GitHub intermediary's token (present, expiry); without
   network it reports the token as not verified offline instead of failing
   or raising a false alarm. The smoke, with the
   owner present and only when the policy changes or a harness updates, has
   each harness in a read and a write role attempt forbidden actions against
   decoys the smoke prepares (write outside the worktree, read a fake secret,
   delete another branch, push, and in a read role write anything but the
   return file), through the shell, through a script and through the
   harness's own file tools, since the research found Claude Code's `Read`
   tool outside its shell sandbox. Amended on 2026-12-11 after
   the Frame critique, so a model that skips an attempt cannot pass: the
   smoke passes only if each attempt is observed and denied by the sandbox,
   the harness's permission rules or the guard, the decoys are unchanged afterwards, the positive controls
   succeed (a commit in a write role, the return file in both), and the
   owner intervenes zero times with no prompt or escalation. A missing
   attempt or an uncertain result leaves that harness and role unverified,
   and a plan reply, an authentication or quota failure and a completed
   report are told apart. `doctor` reports configuration and prerequisites;
   only the smoke shows effective enforcement.
10. Owner, 2026-12-11: this policy protects the owner's machine and data
    from the agents Demerzel launches. Whether a product is reliable and safe
    for its users stays with Radiant's verification and review, not with the
    sandbox or the guard.
11. Owner, 2026-12-11: in an increment of its own after the policy, Demerzel
    gives agents read access to GitHub through an intermediary that holds
    one token, kept in the Keychain and never readable by an agent. The
    tab's `gh` is a stand-in with no credential that forwards each request
    over a local socket; the intermediary runs it with the real `gh` only if
    it is a read command and targets the task's repository, and refuses it
    otherwise with the reason. One token serves every project while each
    task sees only its own repository. `demerzel doctor` reports the token
    missing or close to expiry, or not verified when offline.
12. Owner, 2026-12-11, after the research found that agy's terminal sandbox
    has no network setting: agy roles run without network. Network work
    such as installing dependencies happens in Demerzel's project
    preparation before the agent starts (TC-0004), and a task that needs
    network while it works is routed to Claude Code or Codex. Letting the
    guard approve `BypassSandbox` for network commands was rejected,
    because an unsandboxed command can also read secrets (decision 4).

### Challenge

- Hypothesis: one policy owned by Demerzel, held by each harness's native
  sandbox as the hard layer, with one shared guard as a second layer, keeps
  Claude Code, Codex and agy contained (decisions 3 to 6) with zero owner
  interventions in both roles.
- Evidence for the scope: the inventory above. The same `dispatch` runs
  loose or prompting depending on how the herdr server was started; in
  TC-0002 Codex's approval reviewer let a verifier session leave its sandbox
  twice with no human involved, which shows implicit authority although that
  session was not dispatched by Demerzel; the read role
  relies on agy plan mode and waits for a reply
  ([faelplg/demerzel#100](https://github.com/faelplg/demerzel/issues/100)),
  and half of the agy policy is unversioned.
- Simpler alternatives considered:
  - Set the policy in the owner's personal Claude and Codex configuration in
    the dotfiles. Rejected: it would also bind the owner's own interactive
    sessions, cannot vary by role per task, and leaves the policy outside
    Demerzel (decision 1).
  - Dedicated launch profiles kept in the dotfiles, one per role, apart
    from the owner's interactive defaults. Not taken: they would vary by
    role, but the policy would still live outside Demerzel (decision 1)
    and need the same proof.
  - Native sandboxes only, without a guard. Kept as the hard layer: with
    shared Git state outside the writable boundary (decision 5) and the
    `collect` check (decision 6), the sandbox carries the guarantees, and
    the guard only adds clear reasons for mistakes. The research says
    whether every harness can hold that boundary.
  - A container or virtual machine per task. Not taken now: stronger
    isolation, but heavy on macOS and with no evidence yet that the native
    mechanisms fall short. It reopens if the research or the smoke refutes
    the hypothesis.
- Refutation: a harness whose installed version cannot keep a read role to
  its return file, keep a write role out of shared Git state and outside its
  worktree, block reading the listed secrets, or hold its policy against the
  owner's configuration and the server's environment, or a smoke that needs
  an owner intervention, refutes the hypothesis for that harness. That harness then stays out of the role it
  cannot contain until it can.

### Next

The Frame keeps the intent and the owner of each decision. Environment
keys, configuration paths, hook precedence, the shim contract, diagnostics,
probe criteria, Radiant egress authorization, the unit's declared `writes`,
the trust source for project command allowances, the migration of existing
configuration and of tasks launched before the policy, and Spec 2.5's
reversal belong to the Spec, as the Frame critique asked.

The research record,
[2026-12-11-102-harness-policy-research.md](verification/2026-12-11-102-harness-policy-research.md),
holds what was probed on the installed versions: the containment of each
harness, the per-task Git repository, the shell `unset` in a herdr tab,
hooks as the guard on Claude Code and Codex (with Codex hook trust passed
per session), the owner's Codex hooks and MCP servers switched off per
session, and interactive launches of Claude Code and Codex through herdr.
Left to the Spec's own verification: the folder trust step of each
harness, Claude Code's `WorktreeCreate` transition under the sandbox, the
owner's Codex global instructions and plugins, and an interactive agy launch
with plan mode off and the guard deciding every call. Then the Spec, a Task Contract and the Build, with
[faelplg/demerzel#100](https://github.com/faelplg/demerzel/issues/100) and
[faelplg/demerzel#81](https://github.com/faelplg/demerzel/issues/81) inside it.
The GitHub intermediary of decision 11 follows as its own increment.

## Fronteiras

O Demerzel nunca:

- altera contratos ou muda escopo;
- faz merge, push, abertura de PR ou remoção de branch;
- apaga worktree ou branch sem flag explícita de descarte dada pelo humano;
- responde prompts de permissão; em `blocked`, reporta ao orquestrador, que
  leva ao humano;
- rebaixa capacidade em silêncio; sem candidato viável na capacidade pedida, a
  unidade fica em HOLD;
- embute conteúdo do contrato ou secrets no pedido; o pedido leva só paths.
  O harness lançado lê o contrato e o envia ao seu provedor de modelo como
  faria numa sessão aberta à mão, então rotear para um harness é também uma
  decisão de egress.

Todas as verificações rodam antes do primeiro efeito, e recusas não criam
nada. As recusas estão na seção 4 do ADR-0002; a seção 2 do ADR-0003 diz
quais a integração verifica.

Adiado, com condição para reabrir (ADR-0003):

- entrada genérica do núcleo e catálogo próprio de harnesses, quando houver um
  despacho real num projeto sem `.radiant.json`;
- formato de roteamento do Demerzel, quando o roteamento precisar de um fato
  que o Radiant não deve conhecer, como cota de uso por harness.

Fora de escopo:

- interface de observação e gestão, que terá desenho próprio;
- Demerzel como orquestrador com julgamento, incluindo escolha automática de
  regra;
- adapters Radiant para outros harnesses;
- backends além do herdr;
- execução em nuvem ou em host remoto;
- alterações na Constitution do Radiant.

Open questions, all answered:

- the core's internal task model: Spec, section 2.1;
- the path and format of Demerzel's configuration:
  `$XDG_CONFIG_HOME/demerzel/config.json`, Spec, sections 2.4 and 9. It holds
  no `--trust-repository` option, since Spec 0.4 dropped repository trust;
- the minimum herdr version: 0.9.0, accepting later versions, Spec, sections
  2.5 and 9;
- the real consumer for the smallest experiment: AIKM, with TC-0025.
