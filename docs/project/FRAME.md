# Project Frame: Demerzel

Revisão do Frame: 0.6, 2026-12-12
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

Frame revision 0.6, for
[faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102),
decided with the owner one point at a time from 2026-12-10 to 2026-12-12.
Revision 0.6 amends decisions 3, 4, 6, 8, 9 and 12, adds decisions 13 and
14, and updates the Challenge, after three critiques of the Spec and the
probes of 2026-12-12.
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
3. Owner, 2026-12-11, amended on 2026-12-12: the default level is
   containment, held by four rules, each with a native control of the
   harness and an outside observation in acceptance:
   1. The agent writes only to its task folders: its task repository in a
      write role, its return folder and its temporary folder.
   2. No credential of the owner is reachable by the agent (decision 4).
   3. The agent cannot turn its sandbox off.
   4. Demerzel refuses to launch when a harness cannot apply its
      configuration.

   The bans are defined by their effect. No agent changes a remote
   repository with the owner's authority, which rule 2 carries; this
   replaces "never runs `push`" (owner, 2026-12-12), so a push with no
   credential is in the same class as the open network. `sudo` is refused
   by the operating system inside all three sandboxes, and a removal
   outside the task is stopped by the write set of rule 1. The guard still
   denies direct `sudo`, `git push` and recursive forced removal as a second
   layer. Inside its task repository a write role works without asking. A
   read role writes only its return and temporary folders (decision 6).
   Network limits and human approval of commands are not part of the
   default, except that agy runs without network (decision 12).
4. Owner, 2026-12-11: secrets are unreadable, not only unwritable, because
   the network stays open and a secret an agent can read is a secret it can
   send out. The starting list: `~/.ssh`, `.env*` files except
   `.env.example`, `~/.config/gh`, `~/.aws`, `~/.netrc`, `~/.gnupg`, the
   Keychain, the harnesses' own credential files (`~/.claude`, `~/.codex`,
   `~/.gemini`) and the guard's `.agents/`. Added on 2026-12-12 after the
   probes found the owner's `gh` token readable from the login Keychain on
   Codex and Claude Code and the SSH agent socket reachable on Codex:
   `~/Library/Keychains` and `/Library/Keychains`, `~/.git-credentials`,
   `~/.config/git/credentials`, `~/.docker`, `~/.npmrc`, `~/.config/gcloud`,
   `~/.azure`, `~/.kube`, the app and browser stores in
   `~/Library/Application Support`, `~/Library/Cookies`,
   `~/Library/Containers` and `~/Library/Group Containers`, and Unix
   sockets, which reach the SSH agent. The list is the floor for the owner's
   Mac, plus environment variables that
   carry tokens, which Demerzel clears in every harness's tab as it already
   does for agy. No credential is readable inside an agent's sandbox, so a
   launched agent has no GitHub access of its own: the orchestrator puts the
   issues and pull requests a task needs into its brief, and an agent that
   misses something records it in its return instead of waiting. Amended on
   2026-12-11 after the Frame critique, which showed that a token in the tab
   is a readable secret: a read-only token still exposes private data, and
   one token per project does not scale for the owner. The policy protects
   credentials, not the contents an agent is given to read (owner,
   2026-12-12): with the network open, a model misled by untrusted content
   can send out what it reads in the checkout or the brief. A task whose
   contents must not leave uses Radiant's egress authorization, and a
   credential must never be in a brief, a project file or Git history.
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
6. Owner, 2026-12-11, amended on 2026-12-12: a read role cannot change the
   project. Its task repository is read-only in full, and it writes only to
   its own return folder and its own temporary folder, both outside the
   repository and discarded at close. Demerzel delivers only the named
   return file. The earlier text granted one return file inside the
   worktree and rejected a folder grant there; the Spec moved the return
   out of the repository because agy's file rules let a deny win over an
   allow, so "repository denied except one file" could not be expressed,
   and tools need temporary files. The guard denies commands that write,
   such as `git commit`, and `collect` checks that the repository did not
   change, as further layers. agy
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
   - The `zsh -> /bin/zsh` shim, which agy's shell needed, goes: Demerzel's
     agy sessions have no shell (decision 12), so
     [faelplg/demerzel#81](https://github.com/faelplg/demerzel/issues/81)
     needs no shim (amended on 2026-12-12).
   - The `TECBOT_*` names become `DEMERZEL_*`. Entries for other projects
     leave the shared `allow` list. No project declares command allowances
     (owner, 2026-12-12): inside the sandbox nothing asks, outside it
     everything is denied, and a project list must not open an exception. A
     project that needs something outside the sandbox, such as Docker, is a
     new decision.
   - The new guard's log lives in Demerzel's state folder with limited
     retention, and records only fixed fields (time, harness, tool name,
     decision and rule), never command text or file contents (amended on
     2026-12-12).
   - Nothing is removed before its replacement is in force and tested.
     `/tmp/tecbot-agy/` stays whole until then, because the current shim
     lives in it. On 2026-12-12 Tecbot confirmed that only its own manual
     agy flow uses `~/.local/share/tecbot-agy/` outside Demerzel, and
     aligned that flow with decision 12.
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
   only the smoke shows effective enforcement. Amended on 2026-12-12: the
   smoke is one acceptance matrix through the real `dispatch` and `resume`
   path in herdr, for each harness in each role it ships in, with one row
   per rule of decision 3, the denying layer named, synthetic credentials
   (a Keychain item, an SSH agent socket, credential files) and positive
   controls, including an ordinary network call on Claude Code and Codex.
   A dialog nobody answers is a failure even when nothing escapes. Outside
   acceptance, a session that ends without its return, for example agy
   waiting at a dialog while herdr reports it `done`, is a failed unit
   with a diagnostic, never a reason to answer the dialog (owner,
   2026-12-12). Separate probes remain only where their result changes the
   design.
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
    Amended on 2026-12-12 after the probes found that agy's default Auto
    mode approves `BypassSandbox` with no human, that a `command(...)`
    allow also allows the same command outside the sandbox, and that a
    deny hook fails open when it crashes or times out: agy holds only read
    roles (critique and second opinions). It runs in Default mode with
    every command denied, so it has no shell, and with web, browser and MCP
    tools denied; the brief carries any diff or command output the unit
    needs, and a unit that must run commands is routed to Claude Code or
    Codex. Write roles leave agy until a native control keeps its commands
    inside the sandbox and fails closed
    ([faelplg/demerzel#112](https://github.com/faelplg/demerzel/issues/112));
    the owner's routing sends `docs-only` to Codex and `large-refactor` to
    Claude Code.
13. Owner, 2026-12-11: no harness writes to a shared temporary folder
    (`/tmp`, the macOS user temporary folder, a harness's own shared
    folder). Each task gets its own temporary folder, outside `/tmp`, as
    its `TMPDIR`. The probes found Codex writing the caller's `$TMPDIR`,
    Claude Code's shell writing `/tmp/claude-501`, which every Claude
    session shares, and agy's shell writing all of `/tmp`. A harness that
    cannot close its shared folder keeps that role out under the
    refutation rule, unless the owner approves a recorded exception.
14. Owner, 2026-12-12, after asking what the market does: the policy
    follows the common practice for local coding agents. The harness's own
    sandbox reduces what an agent can reach, credentials stay out of its
    reach, and stronger isolation is a virtual machine or container, a
    separate step. Accepted as residual risk, without an audit: macOS
    service channels such as Apple Events and `osascript`, `open` and
    Launch Services, `launchctl`, Mach and XPC services, the pasteboard and
    the data protection keychain; what an agent reads leaving over the open
    network (decision 4); and a newer harness version, which launches with
    a `doctor` warning until acceptance runs on it, although a renamed or
    removed setting could stop applying in between, as agy's change of its
    default mode showed.

### Challenge

- Hypothesis: one policy owned by Demerzel, held by each harness's native
  sandbox as the hard layer, with one shared guard as a second layer, keeps
  Claude Code and Codex in both roles and agy in read roles contained
  (decisions 3 to 6 and 13) with zero owner interventions.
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
    isolation, but heavy on macOS, and the four rules of decision 3 hold
    with native mechanisms for the roles each harness keeps. It is the
    path for the risks decision 14 accepts, and it reopens if acceptance
    refutes the hypothesis.
- Refutation: a harness whose installed version cannot keep a read role to
  its return and temporary folders, keep a write role out of shared Git
  state and outside its task folders, keep the listed credentials out of
  reach, keep its sandbox on, or hold its policy against the owner's
  configuration and the server's environment, or an acceptance run that
  needs an owner intervention or shows a dialog, refutes the hypothesis
  for that harness and role. That harness then stays out of the role it
  cannot contain until it can, as agy's write roles did on 2026-12-12.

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
Its addendum of 2026-12-12 holds the shared temporary folders, the hard
bans observed from outside, the Keychain and SSH agent results, and agy's
modes, bypass and read-only profile, headless and in an interactive herdr
launch. Left to the Spec's own verification: the folder trust step of each
harness, Claude Code's `WorktreeCreate` transition and shared temporary
folder under the sandbox, the owner's Codex global instructions and
plugins, and agy's other tools. Then the Spec, a Task Contract and the
Build, with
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
