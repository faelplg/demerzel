# Spec: Demerzel

Spec revision: 0.27, 2026-12-12
Frame: [revision 0.6](FRAME.md)
Referência Radiant: 87bb5b3df55c25bcd74590c080c5e396304e7850

Esta Spec define o comportamento observável do primeiro incremento: o núcleo
de despacho, a integração Radiant e os comandos `dispatch`, `resume`,
`status`, `units`, `wait`, `collect` e `close`. Intenção, hipótese e fronteiras
estão no Frame. As decisões de origem são o ADR-0002 e o ADR-0003 do Radiant
(`docs/adrs/` no checkout indicado pelo pin). As decisões que o Frame deixou
em aberto e as que as fontes não tomavam foram aprovadas pelo owner em
2026-10-17 e estão registradas na seção 9. A revisão 0.4 aplica as provas do
incremento 1 do Plan, em `docs/project/verification/`: cada harness tem seu
modo de criar o worktree, e a confiança passa a ser pré-requisito do owner.
Revision 0.15 adds the project preparation of section 2.6, for
[faelplg/demerzel#30](https://github.com/faelplg/demerzel/issues/30): Demerzel
creates every worktree itself, prepares it, and only then starts the agent,
and a dispatch holds a lock of its own task.

Revision 0.19 launches units as tabs in the project's existing herdr workspace, for faelplg/demerzel#29.

Revision 0.21 takes harness launch facts from the pinned Radiant adapters and launches agy-routed units with Demerzel's agy-only settings and the user's guard hook, for faelplg/demerzel#60 and #76 (UC-DMZ-01 and UC-DMZ-06).

Revision 0.23 adds the read-only setup command `demerzel doctor` for
[faelplg/demerzel#79](https://github.com/faelplg/demerzel/issues/79) (UC-DMZ-07).

Revision 0.26 adds the harness permission policy of section 2.7, for
[faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102): every
harness launches with Demerzel's own sandbox, permission rules and guard,
each task works in a Git repository of its own, and the return file lives
outside the work area (UC-DMZ-01 to UC-DMZ-04, UC-DMZ-06 and UC-DMZ-07).

## 1. Conceitos

| Termo | Significado |
| --- | --- |
| Tarefa | O que o núcleo despacha: harness, modelo, esforço, paths e pedido já resolvidos. Não conhece Radiant. |
| Unidade | Item do bloco `radiant-units` de um Task Contract. A integração a transforma em tarefa. |
| Projeto | Repositório Git de onde o orquestrador chama o Demerzel, identificado pelo checkout principal. |
| Registro | Estado do Demerzel por projeto, em `$XDG_STATE_HOME/demerzel/`. |
| Backend | Superfície própria do Demerzel para criar worktree, abrir sessão, iniciar agente, conferir o lançamento, enviar pedido, ler estado e encerrar. O herdr é a primeira implementação. |
| Retorno | Arquivo que a sessão despachada grava num path fixo do worktree. Para unidades Radiant, o Completion report. Since revision 0.26, the session writes it in the task's return folder and `collect` delivers it to `returnPath` in the caller checkout (section 2.7.3). |
| Task repository | Since revision 0.26, the Git repository of its own where a task works, reading the main repository's objects without writing them (section 2.7.2). It replaces the worktree of earlier revisions, and the record still calls it `worktree`. |

## 2. Núcleo

O núcleo vive em `src/core/` e não importa nada da integração. Ele não lê
`.radiant.json`, contratos, regras de roteamento nem adapters, e não executa
nada do checkout Radiant.

### 2.1 Modelo de tarefa

```ts
type Task = {
  id: string;            // ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$, nunca reutilizado no projeto
  harness: string;       // a Radiant adapter name; its cli and efforts come from the adapter facts
  model: string;         // ID completo, nunca alias
  effort?: string;       // registrado; omitido do lançamento se o harness não aceitar
  branch: string;        // nome completo, já com prefixo; validado por git check-ref-format
  base?: string;         // ref; ausente usa o branch atual do checkout chamador
  writes: string[];      // paths relativos normalizados, ver abaixo
  dependsOn: string[];   // IDs de tarefas do mesmo projeto
  request: Request;      // ver 2.2
  returnPath: string;    // path relativo dentro do worktree; since 0.26, the delivery path in the caller checkout (2.7.3)
  approval?: "human";    // exige --human-approved na chamada
  provenance: Record<string, string>; // gravado e devolvido, sem interpretação
};
```

A integração preenche `provenance` com revisão e raiz do Radiant, path do
contrato, ID da regra e `base_ref`, a ref da base pedida (seção 3, item 3).
O núcleo só grava e devolve esses campos.

`writes`: cada path é relativo à raiz do projeto, separado por `/`, sem `/`
inicial, sem segmento vazio, `.` ou `..`; uma `/` final só marca diretório e
não muda a comparação. Fora disso é `task-invalid`. Dois paths se sobrepõem
quando os segmentos de um são prefixo dos segmentos do outro, iguais
inclusive: `src/` sobrepõe `src/a.ts` e `src`, mas não `src-old/`. A
comparação é byte a byte, com diferença de caixa, e não resolve symlinks:
`writes` declara intenção, e um alias por symlink ou por caixa não é
detectado. Lista vazia não sobrepõe nada.

O ID nunca é reutilizado: qualquer ID já registrado, inclusive `closed`, é
`task-exists`. Repetir uma unidade que falhou é uma unidade nova, com outro
ID, porque o branch da tentativa anterior continua existindo.

### 2.2 Pedido

O montador do pedido fica no núcleo e garante a regra de egress do Frame: o
pedido leva só identificadores, refs e paths, dentro de um texto fixo do
Demerzel.

```ts
type Request = {
  role: string;                          // ^[a-z][a-z0-9-]{0,63}$
  pointers: Array<
    | { label: string; path: string }    // absoluto e existente, ou relativo e presente no commit base
    | { label: string; ref: string }     // commit completo, 40 ou 64 hex
  >;
};
```

Labels seguem `^[a-z][a-z0-9-]{0,31}$`. Um path com quebra de linha, um path
inexistente ou uma ref fora do formato é recusa. O texto final é o texto fixo,
o ID da tarefa, o papel, os pointers e o caminho de retorno, e é gravado no
registro. The return path in the text depends on the task: a legacy task
(section 2.7.9) carries `returnPath`, relative to its worktree; a policy
task carries the absolute path of the return file in its return folder
(section 2.7.3), never `returnPath`, which only `collect` uses to deliver.

### 2.3 Registro

- Raiz: `$XDG_STATE_HOME/demerzel/`, ou `~/.local/state/demerzel/` sem a
  variável.
- Projeto: `projects/<nome-do-repo>-<12 hex do sha256 do path real do
  checkout principal>/`. O checkout principal vem de
  `git rev-parse --git-common-dir`, para que um orquestrador num worktree veja
  o mesmo registro.
- Dentro do projeto: `tasks/<id>.json`, um arquivo por tarefa, gravado por
  arquivo temporário e rename; `worktrees/<id>/`, os worktrees criados; e
  `lock`. Since revision 0.15, also `locks/<id>.lock`, the task lock, and
  `logs/<id>/prepare.log`, the output of the preparation (section 2.6).
  Since revision 0.26, also `returns/<id>/`, the return folder, `tmp/<id>/`,
  the task's temporary folder, and under `logs/<id>/` the harness settings,
  `policy.json` and `guard.log` (section 2.7). A task records `policy: 1`
  and its three sets in `recorded`, before the first effect.
- O lock é pego por todo comando que grava no registro: `dispatch`, `resume`,
  `collect` e `close`. Until revision 0.14 it serialized every write; since
  revision 0.15 it serializes the decisions about several tasks, and a
  task file is written by the holder of its task lock, as the next bullets
  say. `status` e `wait` só leem e não o pegam; como cada
  arquivo de tarefa é trocado por rename, eles nunca leem um arquivo pela
  metade.
- Since revision 0.15 the two locks split the work. The project lock
  serializes the decisions that read several tasks: the refusals of
  `dispatch` (ID, dependencies, `writes`, branch, worktree, agent name) and
  the planning of a recovery. A task file is written only by the holder of
  that task's lock, and the registry has no file shared between tasks:
  each task has its own task file, lock file and log. So a write needs the
  project lock only when it rests on a decision about other tasks. Every
  write of a `dispatch` after `recorded` touches only its own task, and the
  cross-task facts other commands read from it, its ID, `writes`, branch and
  worktree, are fixed in `recorded` and never change. That is why a
  `dispatch` may record its own `launch-failed` under the task lock alone
  when it cannot take the project lock back: a reader holding the project
  lock sees the task file before or after the rename, `launching` or
  `launch-failed`, and both reserve the same `writes`.
- O lock é um `flock(LOCK_EX)` do sistema operacional no arquivo `lock`,
  pedido sem bloquear e repetido em intervalo curto por até 30 s. O kernel
  solta o lock quando o processo termina, de qualquer jeito, então não existe
  lock abandonado nem retomada. O Bun chega ao `flock` da libc por
  `bun:ffi`, sem dependência. Esgotado o tempo, a recusa é `project-locked`.
  O comando grava no arquivo o próprio pid e horário só para diagnóstico; a
  exclusão não depende desse conteúdo.
- Quem tem o lock só solta depois de gravar o último estado do comando.
  Um `dispatch` segura o lock de `recorded` até `launched` ou
  `launch-failed`, inclusive durante o envio, with one exception: it
  releases the project lock while the preparation runs (section 2.6) and
  takes it back, with the same 30 s wait, before the next record.
- Task lock: an `flock(LOCK_EX)` on `locks/<id>.lock`. It tells a live
  `dispatch` from an interrupted one, which the project lock alone can no
  longer do once it is released during the preparation. Only the holder of
  a task lock writes that task's file, and every writer reads the task file
  only after it holds that task's lock, so no write starts from a stale copy.
  A task lock is never waited for while the project lock is held, so no
  command can block a `dispatch` that needs the project lock back. Creating
  a lock file is not an effect, like the project's `lock`; a task with no
  lock file has a free task lock. Only the holder stamps the file with its
  pid and time, for diagnosis.

  | Command | Order | Task lock busy | Reads the task | Releases |
  | --- | --- | --- | --- | --- |
  | `dispatch`, own task | project lock (30 s wait), then the task lock without waiting, before `recorded` | cannot happen: the ID is new, else `task-exists` | it writes the first copy | after its last record |
  | `dispatch`, preparation | releases the project lock after `prepare_started_at`, keeps the task lock, takes the project lock back with a 30 s wait | | | the project lock again after its last record |
  | `resume`, `collect`, `close` | project lock (30 s wait), then the target's task lock without waiting | `task-busy`, no effect | after taking the task lock | after their last record |
  | Recovery inside `dispatch`, `resume`, `close` | under the project lock, each task in `recorded` or `launching`: its task lock without waiting | the task is skipped and left as it is | after taking its task lock, and the lifecycle is checked again | at the end of the command, after publishing or without publishing |
  | `status` | no project lock; each task in `recorded` or `launching`: opens an existing lock file read-only, tries the task lock without waiting, releases it at once | the task shows as it is | before, without a lock, and again after taking the task lock; `interrupted: true` only if the reread task is still in `recorded` or `launching`, else it shows the reread task | at once |

  If the project lock cannot be taken back after the preparation, the
  `dispatch` still holds its task lock, so it records `launch-failed` with
  the reason and `created` as it is, and exits with `1`. A `status` that
  holds a task lock for that instant can make a recovery skip the task;
  the task stays as it is until the next command recovers it. It touches
  only tasks in `recorded` or `launching`, so it can never hold the lock of
  a new task's `dispatch`. A `resume`, `collect` or `close` that meets it
  gets `task-busy`, a refusal with no effect, for a task those commands
  refuse anyway by lifecycle.
- Cada tarefa registra: a tarefa recebida, o pedido final, harness, modelo,
  esforço aplicado ou omitido, base (ref e commit), branch, path do worktree,
  IDs no backend (workspace, aba, pane, nome do agente), `provenance`, ciclo de
  vida, recursos criados e o histórico de transições com horários.
- Since revision 0.19, `recorded` includes `project_workspace` as
  `{ id: string; label: string; source: "directory" | "config" }` and
  `backend_ids.workspace` with that ID, before the first effect. It is never
  resolved again for that task. Tab and pane IDs are recorded as confirmed.
  `created` lists worktree, tab, pane and agent, never workspace. Tasks from
  before 0.19 have no `project_workspace` and are not migrated.
- A decisão de roteamento é gravada antes do primeiro efeito e nunca é relida
  para decidir de novo.
- Ordem das gravações no `dispatch`: `recorded` com a decisão; `launching`
  antes do primeiro efeito; cada recurso entra em `created` logo depois de
  criado; `send_started_at` antes do envio; `launched` com o desfecho do
  envio. Cada gravação termina antes do passo seguinte começar. Since
  revision 0.15 the effects run in this order: branch and worktree, created
  by the core (section 2.6); `prepare_started_at`, then the preparation, then
  its outcome; session; agent; launch check; send.
- Projeto ausente: um comando chamado fora de um repositório Git não tem
  projeto nem registro, e a recusa é `not-a-project`.
- Recuperação: `dispatch`, `resume` e `close`, os comandos que pegam o lock e
  falam com o backend, ao encontrar tarefa em `recorded` ou `launching` take
  its task lock without waiting, by the table above. If they get it, they
  read the task again and, if it is still in `recorded` or `launching`, its
  `dispatch` was interrupted, because a live one would hold the lock; if
  they do not, the task is left as it is. A recovery is published only when
  the command gets past all of its refusals; a refused command writes
  nothing, and the task stays for the next one. Antes de agir,
  gravam a recuperação e o motivo `interrupted`
  no histórico. `collect` não recupera e só grava a própria tarefa:
  - `recorded`: `launch-failed` com `created` vazio, porque nenhum efeito
    começou;
  - `launching`, including an interrupted preparation: checks branch and
    worktree in Git, the tab by recorded ID or the label fallback of section
    2.5, and the agent by name. It records confirmed tab and pane in
    `backend_ids` and `created`, never a workspace. A foreign-agent candidate
    is not adopted; the recovery history detail gains exactly
    `tab_not_owned: { tab: <candidate ID>, agents: [<sorted names>] }`.
    With a live agent the task becomes `launched`, with `request_sent:
    unknown` if `send_started_at` exists, otherwise `false`; without one,
    `launch-failed`. Recovery does not check the launch postcondition;
    `resume` always checks it before sending. Legacy tasks without
    `project_workspace` use recorded IDs and agent name only;
  - nada é relançado nem reenviado sozinho.

Ciclo de vida gravado:

| Estado | Significado |
| --- | --- |
| `recorded` | Decisão gravada, nenhum efeito ainda |
| `launching` | Primeiro efeito iniciado |
| `launch-failed` | Falha depois do primeiro efeito, ou pós-condição que não confere no `resume`; `created` lista o que existe |
| `launched` | Agente iniciado; `request_sent` é `true`, `false` ou `unknown` |
| `collected` | Retorno lido por `collect`, com digest |
| `closed` | Encerrado por `close` |

Estado observado, calculado a cada comando para tarefas `launched` ou
`collected`, sem gravar julgamento. São dois campos independentes, porque o
agente pode gravar o retorno e continuar trabalhando:

| Campo | Valores | Origem |
| --- | --- | --- |
| `agent` | `working` | herdr `working` |
| | `blocked` | herdr `blocked`: prompt de permissão, confiança ou pergunta |
| | `idle` | herdr `idle` ou `done` |
| | `unknown` | herdr `unknown` |
| | `lost` | pane ausente no snapshot; nunca relançado sozinho |
| `report` | `present`, `absent` | arquivo de retorno no worktree; since revision 0.26, in the return folder (section 2.7.3) |

Todo comando que fala com o backend reconcilia o registro com
`herdr api snapshot` antes de agir. `collect` não fala com o backend: lê só o
arquivo e devolve `agent: null`.

Falha do backend no meio de um comando, como o servidor caindo entre a
sondagem e o snapshot, uma resposta que não é JSON ou um erro de transporte:

- antes do primeiro efeito do comando, é a recusa `backend-unavailable`,
  sem efeito, como uma sondagem que falha;
- depois do primeiro efeito, o comando grava o que já sabe, segue a regra do
  passo em que parou (por exemplo `launch-failed` com `created`, ou
  `request_sent: unknown` num envio) e sai com `1`, com o agente observado
  como `unknown`;
- em todos os casos, a mensagem traz o comando do backend que falhou e o
  resumo do erro dele, nunca o texto do pedido nem conteúdo de arquivo.

### 2.4 Configuração

Um arquivo do usuário, gerado pelo dotfiles como o `routing.json` do Radiant:
`$XDG_CONFIG_HOME/demerzel/config.json`, ou `~/.config/demerzel/config.json`
sem a variável. JSON, porque o Bun lê sem dependência e porque é o formato do
`routing.json`.

```json
{
  "schema": 1,
  "herdr": {
    "session": "lab",
    "workspace_labels": { "/path/to/radiant": "radiant-core" },
    "launch": { "agy": {
      "guard_dir": "/path/to/user/guard",
      "trusted_workspaces": ["/path/to/project"],
      "auto_approve_allowlist": false,
      "path_prepend": ["/tmp/tecbot-agy/shim"],
      "env": { "LC_ALL": "C" }
    } }
  },
  "radiant": {
    "root": "/Users/fael/workspaces/github/faelplg/radiant",
    "branch_prefix": "radiant/"
  }
}
```

- `schema`: exatamente `1`. Chave desconhecida é recusa.
- `herdr`: lido só pelo backend herdr. `session` é opcional e segue
  `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`; presente, toda chamada ao herdr leva
  `--session <nome>`, inclusive a leitura de versão; ausente, o herdr usa a
  sessão padrão. O herdr 0.9.0 só escolhe a sessão por essa flag, sem
  variável de ambiente.
- `herdr.workspace_labels` is optional, an object (not null or an array)
  from main checkout real paths to workspace labels. Keys must be absolute,
  slash-separated paths, with no empty, `.` or `..` segment, trailing slash
  or control character (U+0000 through U+001F or U+007F). Keys are compared
  byte for byte with the main checkout real path, without resolving symlinks
  in keys; nonexistent paths are accepted. Values are strings of 1 to 128
  characters without control characters or surrounding whitespace. Invalid
  entries refuse every command with `config-invalid`, exit 2, before effects.
  The English message names `herdr.workspace_labels`, the offending key
  quoted with `JSON.stringify` and the rule, never the value; `next` says
  "Fix the herdr block of the Demerzel configuration and run again."
  Unknown herdr keys still refuse. Without a matching entry the label is
  the main checkout's directory basename, including from linked worktrees.
- `herdr.launch` is optional and accepts only `agy`, an object with required
  `guard_dir` (absolute path without control characters); optional
  `trusted_workspaces` (unique absolute paths without control characters),
  `auto_approve_allowlist` (boolean, default false), `path_prepend` (absolute
  directories without `:` or control characters), and `env` (names matching
  `^[A-Z_][A-Z0-9_]*$`, strings without control characters). `env` forbids
  `HOME`, `PATH` and the five guard override variables listed in section 2.5.
  Unknown keys refuse. Validation reads no path on disk. Every violation
  refuses every command before effects with `config-invalid`, exit 2, an
  English message naming `herdr.launch`, the offending key or index (keys
  quoted with `JSON.stringify`) and the rule, never an env value. `next`:
  "Fix the herdr block of the Demerzel configuration and run again."
  `herdr.session` and `herdr.workspace_labels` retain their rules. Since
  revision 0.27, `guard_dir` is no longer required, the block is optional
  for agy support, and its keys keep these shape rules but have no effect
  (section 2.7.9).
- `radiant`: lido só pela integração. `root` é obrigatório para despachar
  unidades, não tem padrão e precisa ser um path absoluto; relativo é
  `config-invalid`. `branch_prefix` é opcional, padrão `radiant/`; só a
  chave ausente usa o padrão, e `null` é tipo errado.
- Arquivo ausente: o núcleo usa os padrões e a integração recusa por falta de
  `radiant.root`.

### 2.5 Backend herdr

Minimum version: 0.9.0 (ADR-0002). Tab operations were checked on 0.9.5;
on 0.9.0 only `tab create` was observed working. A snapshot without tab
labels fails safe as `backend-unavailable`. The scenario records its version. O Demerzel lê
`herdr status --json`, na sessão da configuração, e exige `server.running`, `server.compatible` e
`server.version` igual ou acima da mínima.

| Operação | herdr 0.9.0 |
| --- | --- |
| Create session, Codex | `herdr tab create --workspace <project workspace> --cwd <worktree> --label <label> --no-focus`, in the worktree the core created and prepared. Returns `tab` and `root_pane`. |
| Create session, Claude Code | `herdr tab create --workspace <project workspace> --cwd <project root> --label <label> --no-focus`. The agent enters the prepared worktree through the unchanged hook. |
| Iniciar agente | `herdr agent start <nome> --kind <kind> --pane <root_pane> -- <args>`. No Codex, `<args>` são modelo e esforço. No Claude Code, vêm antes `--worktree <nome> --settings <hook>`, descritos abaixo. |
| Conferir o lançamento, Claude Code | `herdr agent get <nome>`, com o `foreground_cwd` do próprio agente; `git -C <projeto> rev-parse --verify refs/heads/<branch>`; e, no worktree, `git -C <worktree> symbolic-ref HEAD` e `git -C <worktree> rev-parse HEAD`. No Codex não há pós-condição e a conferência passa sem chamada. |
| Enviar pedido | `herdr agent prompt <nome> <texto> --wait --until working --until blocked --timeout <ms>`. Sem `--until`, o `--wait` só volta em `idle`, `done` ou `blocked`, isto é, no fim do turno, e o `dispatch` seguraria o lock do projeto durante todo o trabalho. |
| Ler estado | `herdr api snapshot` e `herdr agent get <nome>` |
| Esperar | Ciclo próprio: a cada intervalo curto, lê `herdr api snapshot` e confere o arquivo de retorno, até cada tarefa chegar a um estado de parada ou o timeout expirar. `herdr agent wait` não serve sozinho: não vê o arquivo de retorno e, sem `--until`, só volta em `idle`, `done` ou `blocked`. |
| Close | `herdr tab close <tab>`; with discard, then `git -C <project> worktree remove <path>`, without `--force`. Since revision 0.26, a policy task's discard follows section 4. |
| Clean the tab environment | Since revision 0.26, `herdr pane run <pane> <line>` between `tab create` and `agent start` (section 2.7.4). |

- `dispatch` resolves the project workspace with a pure Backend operation
  over the snapshot already read under the project lock, after
  `agent-name-taken` and before the task lock, `recorded` and recovery
  publication. Exact byte and case label matching only. No match refuses
  `project-workspace-missing`, naming label, source and main checkout, with
  advice to create it in the configured session or map `herdr.workspace_labels`.
  Several matches refuse `project-workspace-ambiguous`, naming every ID,
  with advice to rename or close extras or map a unique label. Both exit 2
  without task, branch, worktree, preparation, tab, backend effect or recovery
  publication. Only dispatch resolves; other commands do not. A workspace
  removed during preparation makes launch fail with existing worktree and
  branch and the backend error, exit 1. Demerzel creates no workspace.
- The tab label is exactly `<taskId> <agentName>`. The project workspace
  retains its project label. Closing its last tab can remove the workspace
  in herdr 0.9.5; Demerzel records this and neither prevents nor undoes it.
- Snapshot exposes `workspaces: { id, label }[]`,
  `tabs: { id, workspace, label, pane }[]` and
  `agents: { name, status, pane, tab }[]`. A tab chooses its Demerzel
  agent's pane, otherwise the first named agent's pane, otherwise its first
  listed pane, or null. Multiple units in different tabs are valid; two
  Demerzel agents in different panes of one tab refuse the snapshot.
  Task labels matching `^\S+ dz-[0-9a-f]{16}$` must be unique within each
  workspace, but can repeat across workspaces. Other labels may repeat.
  Missing tab label, number, ID or workspace ID and all broken relations
  refuse as `BackendError`, never as an absent resource. An agent absent
  from the snapshot or whose pane is not any tab's selected pane is lost.
  Human tabs and agents do not change a task's state.
- Label fallback is used only for launch-failure reconciliation, recovery
  and close when `backend_ids.tab` is null and `project_workspace` exists.
  It considers only the exact task label in that recorded workspace.
  Matching tabs elsewhere are ignored, even beside a real candidate.
  A candidate passes ownership only with no agent or exactly the task's
  recorded agent; any foreign named agent, alone or beside its own, fails.
  No cwd, title, number or process heuristic is added: the empty tab left
  before agent start must remain recoverable. Legacy tasks have no fallback.
- Tab creation confirmation is all or nothing: nonempty `tab.tab_id`,
  `root_pane.tab_id`, `root_pane.pane_id`, `tab.workspace_id` and
  `root_pane.workspace_id`, equal tab IDs and both workspace IDs equal to
  the recorded workspace. A workspace object is ignored. Any partial or
  contradictory answer fails launch and records nothing from itself;
  a fresh reconciliation snapshot can confirm the tab and pane only through
  the scoped, owned fallback. If unavailable or foreign, IDs stay null;
  a foreign candidate's failure reason names its tab and agents.
  Each confirmed resource enters `created` once, tab then pane then agent.
- O path do worktree é `<registro do projeto>/worktrees/<id>`, decidido antes
  do primeiro efeito para que a recusa de path existente seja verificável.
  Path, branch e base são os mesmos nos dois harnesses. Since revision 0.15
  the core creates the worktree for both, and what differs is only where the
  agent starts.
- Por que dois modos: o Claude Code 2.1.286 confia por path exato e pararia
  no diálogo de confiança em cada worktree novo aberto como cwd; o Codex
  0.166.0 confia pela raiz do repositório e cobre os worktrees dela. Sem
  hook, o `claude --worktree` escolhe sozinho path, branch e base
  (`origin/HEAD` ou o `HEAD` local), o que não serve à integração Radiant.
  So Claude Code starts at the trusted root and enters the worktree through
  the hook, and Codex starts in the worktree. The
  [prepared worktree probe](verification/2026-11-14-prepared-worktree-probe.md)
  showed both with a worktree created by `git worktree add` before the
  agent, with Claude Code 2.1.311 and Codex 0.169.0, 0 of 5 dialogs each.
- Worktree do Claude Code: o agente é iniciado na raiz do projeto com
  `--worktree <nome do agente>` e `--settings <json>`. O JSON tem só um hook
  `WorktreeCreate` de comando, which since revision 0.15 creates nothing: it
  runs `printf '%s' <path>` and so prints only the path of the worktree the
  core already created and prepared. O Demerzel monta o
  comando com o argumento entre aspas simples, no escape de POSIX `sh`, e
  grava o JSON no registro antes do primeiro efeito.
- Pós-condição do lançamento no Claude Code: depois de `agent start`, o
  `foreground_cwd` do agente é o path do worktree, o branch existe e aponta
  para o commit base, e o `HEAD` do worktree é esse branch, nesse commit, e
  não outro branch nem `HEAD` destacado. Se não, a tarefa vai para
  `launch-failed`, com `created` listando o que existe. Assim um hook `WorktreeCreate` ou um
  `disableAllHooks` do próprio projeto, que se combinam com o `--settings` de
  modos que o Demerzel não conferiu, não passam despercebidos.
- A mesma pós-condição é uma operação própria do backend, usada pelo
  `dispatch` depois de `agent start` e pelo `resume` logo antes de enviar o
  pedido. O `resume` confere sempre, mesmo que o `dispatch` já tenha
  conferido, porque a tarefa pode ter chegado a `launched` pela recuperação
  da seção 2.3, sem conferência, e porque o worktree pode ter mudado enquanto
  o humano liberava o startup. A conferência só lê: não cria, não muda e não
  remove nada. Se ela não confere no `resume`, a tarefa vai de `launched`
  para `launch-failed`, com o motivo e `created` como estava, e o pedido não
  sai.
- Since revision 0.26, folder trust follows section 2.7.4: Codex and agy
  trust the task repository for the session, and Claude Code keeps the
  trusted main checkout below. The rest of this bullet describes earlier
  revisions.
- Confiança: o backend nunca passa `--trust-repository`, que no herdr 0.9.0
  não mudou a decisão de nenhum dos dois CLIs. O owner confia uma vez o
  checkout principal do projeto em cada CLI, como na autenticação inicial.
  Num projeto não confiado, o Codex para no diálogo e a tarefa fica
  `blocked`; o Claude Code com `--worktree` interativo, pela documentação,
  sai com erro, e a tarefa vai para `launch-failed`.
- O herdr exige nome de agente em `[a-z][a-z0-9_-]{0,31}`, único entre os
  agentes vivos. O nome é `dz-` mais os 16 primeiros hex do sha256 da chave do
  projeto seguida de `:` e do ID da tarefa: tem 19 caracteres, começa por
  letra e não colide entre IDs que só diferem em caixa ou pontuação. Antes do
  primeiro efeito, o núcleo confere no snapshot que nenhum agente vivo usa o
  nome; se usa, a recusa é `agent-name-taken`. O nome é gravado no registro e
  nunca recalculado.
- Launch branches use the adapter's `cli`, never its harness name:

  | `cli` / `--kind` | Agent arguments after `--` |
  | --- | --- |
  | `claude` | `--worktree <name> --settings <hook> --model <id> [--effort <level>]` |
  | `codex` | `-c check_for_update_on_startup=false --model <id> [-c model_reasoning_effort=<level>]` |
  | `agy` | `--settings <settingsFile> [--mode plan] --model <id>` |

  Since revision 0.26, a policy task uses the arguments of section 2.7.4,
  which add the policy to each row and drop `--mode plan`. The rows above
  stay as the arguments of legacy tasks.

  The backend receives required facts as its third constructor argument:
  `new HerdrBackend(env, config, { harnesses, access }, options?)`, with no
  default facts. `harnesses` maps adapter names to `cli` and `efforts`;
  `access` maps role names to `read` or `write`. `harnessSupport(h)` returns
  `{ ok: true }` only for an own map entry with a supported cli and, for
  agy, configured `herdr.launch.agy`. Otherwise `{ ok: false, reason }` is:
  `no adapter launch facts for <h>`;
  `<h> uses cli <cli>, which the herdr backend cannot launch`; or
  `<h> uses cli agy, which needs herdr.launch.agy in the Demerzel configuration`.
  Inherited names are unsupported. No harness or effort list lives in the
  backend. Other commands use empty maps and never need Radiant.
- Effort is passed only when included in the adapter's unique `efforts`.
  Otherwise omit it and record, before effects,
  `effort <level> is not in the adapter efforts of <h> (<list or "none">)`.
  An empty list always omits effort. agy never receives an effort flag even
  if a future adapter lists levels: record `cli agy takes no effort flag`.
  Codex's update override remains session-only. Claude and Codex argv,
  cwd and behavior remain unchanged from revision 0.20.
- Until revision 0.25, Demerzel added no permission or bypass flags. For agy only, `--settings`
  carried the session-only permissions below; `--mode plan` only restricted.
  No other permission, mode or trust flag was passed, and no prompt answered.
  Revision 0.26 reverses this (Frame decision 7): Demerzel passes its policy
  to every harness at every launch (section 2.7.4) and still never passes a
  flag that bypasses a sandbox, an approval or hook trust, and never
  answers a prompt.
- For every supported cli, preparation records `cli` before effects.
  For agy it also records `settingsFile: <logDir>/agy-settings.json`,
  `guardDir`, `autoApprove`, `trustedWorkspaces`, `home` from backend HOME,
  `access`, `mode` and the exact `tabEnv` pairs. Values are not re-read
  from configuration for this task. `mode` is `plan` for read or absent
  role access; otherwise null. Only `plan` produces exactly `--mode plan`;
  no other mode exists. Claude and Codex never get mode or agy files/env.
- The agy launch writes settings and installs the guard. A single synchronous
  `onPreparation({ hooksSha256, settingsSha256 })` call records both SHA-256
  digests, including the digest of the exact settings bytes written. The
  launch checks the guard, creates the tab at the worktree cwd, and starts
  the agent with the agy row above:
  `herdr agent start <name> --kind agy --pane <pane> --timeout <ms> -- <args>`.
  There is no worktree flag. A missing callback refuses before any herdr
  call. A prep/check failure is `launch-failed`, exit 1, with `created`
  exactly worktree, step/file in `backend_error`, and no herdr effect.
  Tab confirmation and created order (tab, pane, agent) remain unchanged.
- `Backend.launch` gains optional fourth parameter
  `onPreparation?: (patch: Record<string, unknown>) => void`.
  `LaunchPlan` carries the registry `logDir` and `role: task.request.role`;
  `LaunchCheck` carries recorded `preparation`. The core initializes the
  record with its own deep copy of the data from `prepare`, including nested
  arrays and objects. While launching, the
  callback merges new patch keys, writes the record, and traces `wrote:preparation` before
  returning, with no history event. A repeated key leaves the recorded
  preparation intact in memory and on disk. The callback throws to stop the
  launch before the next herdr call, and the core classifies the refusal as
  a launch error with `source: "core"`. Other backends may ignore the callback.
- Since revision 0.26, the tab environment follows section 2.7.4 for every
  harness, the `TECBOT_AGY_*` pairs are no longer set and `guard_dir`,
  `auto_approve_allowlist`, `trusted_workspaces` and `path_prepend` have no
  effect, and since revision 0.27 neither has `env` (section 2.7.9). The
  rest of this bullet describes earlier revisions.
- agy `tab create` adds one `--env NAME=VALUE` per pair in name order:
  configured env; `TECBOT_AGY_AUTO_APPROVE=1` or `=0` from autoApprove;
  empty `TECBOT_AGY_SETTINGS`, `TECBOT_AGY_ALLOWLIST`, `TECBOT_AGY_INBOX`,
  `TECBOT_AGY_GUARD_LOG`; `HOME=<recorded home>` so the guard hook's `~`
  and the settings' `.ssh` deny rule use the same home regardless of the
  server's HOME; and PATH when path_prepend is configured, joined with `:`
  before backend PATH. An absent/empty PATH adds no trailing `:`.
  Empty guard values are treated as unset by the user's guard. If Z2
  shows herdr refusing empty values, omit the four empty pairs, retain
  auto-approve, and record the inheritance risk as a known limit. Z2 only
  proves herdr accepts `--env K=`, not that a blank overrides a value
  inherited by the pane from the server. Q4 checks the hook environment;
  server inheritance remains a limitation unless separately demonstrated.
- Launch and resume postconditions use recorded preparation, never current
  facts or the harness name. `cli: claude` performs the identity check
  above; `cli: agy` performs the read-only guard check below, requiring
  both recorded digests, `hooksSha256` and `settingsSha256`. A missing digest
  fails explicitly. Other cli values pass without a call. Legacy preparation
  without cli uses the Claude check
  exactly when worktreeName is a string, otherwise passes. Missing or
  changed guard files at resume mean launch-failed and no request sent.
  Send, observation, recovery and close retain their rules; discard removes
  the worktree with excluded .agents without force.

#### agy session preparation

Since revision 0.26, the settings, the guard and its installation follow
section 2.7: the guard is Demerzel's own, `allowNonWorkspaceAccess` is
`false`, and the policy literals below move to the policy of section 2.7.
This subsection describes TC-0006 and stays true for legacy tasks.

`src/herdr/agy/index.ts` exports only `writeAgySettings`, `installGuard`
and `checkGuard` for launch and probe Q4. The Python guard is never ported.

- `policy.ts` is the single typed source of agy settings: `agentMode: ""`
  (Default mode), `toolPermission: proceed-in-sandbox`,
  `allowNonWorkspaceAccess: true`, the captured permissions without any
  `command(...)` allow (push, commit, reset, checkout, rebase and rm ask;
  sudo, rm -rf, .env and `<HOME>/.ssh` writes denied). Since
  [faelplg/demerzel#113](https://github.com/faelplg/demerzel/issues/113):
  Auto mode approves `BypassSandbox` with no human and a `command(...)`
  allow also lets that command run outside the sandbox, so commands run
  only inside agy's terminal sandbox and leaving it asks, which a headless
  session denies. No
  settings key starts with `tecbot`, case-insensitive. It owns the guard
  file names `.agents`, `hooks.json`, `tecbot-guard.json`, flag content
  `{ "autoApproveAllowlist": <boolean> }`, and five override variables above.
  No other source file holds those policy literals.
- `writeAgySettings({ file, worktree, home, trustedWorkspaces })` refuses
  empty/nonabsolute home or a tecbot-prefixed key before writing. It uses
  trustedWorkspaces in order, then the worktree realpath if absent, fills
  HOME in the .ssh deny, creates missing parent ancestors, and writes
  indent-2 JSON with final newline via a temporary file in the same
  directory and rename. Failure leaves an existing file untouched.
  On success it returns `{ ok: true, settingsSha256 }`. On failure it
  returns `{ ok: false, message }`.
- `installGuard({ worktree, guardDir, autoApprove, env })` checks executable
  regular agy-guard.py and regular hooks.json in guardDir; refuses tracked
  .agents entries via Git and differing existing hooks.json; creates .agents
  and copies hooks.json byte for byte; appends exactly one .agents/ line
  to the common Git directory's info/exclude; writes the flag from
  autoApprove with indent 2 and final newline; then requires empty
  `git status --porcelain -- .agents`. Git uses core/git.ts. Stop at the
  first failure without later writes, returning `{ ok: false, step, message }`;
  success returns `{ ok: true, hooksSha256 }`.
- `checkGuard({ worktree, guardDir, hooksSha256, autoApprove, settingsFile, settingsSha256 })`
  uses lstat, read-only: .agents is a real directory; hooks.json is regular
  and its SHA-256 matches; the regular flag file has exactly the expected
  bytes. The regular settings file must contain a JSON object with no tecbot
  key and its SHA-256 must match `settingsSha256`.
  The guard script is still executable and regular. Symlinks fail. Return
  the first failure naming its file.
- Only the user's guard directory owns the script, hook definition and
  allowlist. Demerzel copies hooks.json at install, owns no guard deny
  rules or allowlist, and never reads the owner's settings template at
  runtime. Golden captures pin Demerzel settings to the manual tooling.

- Startup bloqueado (`agent_not_ready`) deixa a tarefa `launched`, com
  `request_sent: false`, observada como `blocked`. O pedido sai depois por
  `resume`. No Claude Code, a pós-condição de lançamento é conferida também
  no startup bloqueado: se cwd, branch e commit base conferem, a tarefa fica
  `launched` e bloqueada; se não conferem, inclusive porque o agente ainda
  não entrou no worktree, vai para `launch-failed`, com `created` listando o
  que existe. O `resume` nunca envia o pedido a um worktree que não foi
  conferido, porque confere de novo antes de enviar.
- `agent_blocked` no envio, isto é, agente já bloqueado antes de receber o
  pedido, deixa `request_sent: false`.
- `agent_prompt_stalled` ou timeout no envio deixam `request_sent: unknown`. O
  Demerzel não reenvia sozinho, porque o pedido pode ter chegado.

### 2.6 Project preparation

A project declares how a fresh worktree is prepared, such as installing its
dependencies, so that a dispatched task can run the project's check without
preparing anything on its own. The preparation is the project's, not the
integration's: the core reads it, and an integration neither adds nor
removes commands.

Declared in `.demerzel.json` at the project root, read from the base commit
with `git show <commit>:.demerzel.json`, like the contract in section 3, so
what runs is what was committed at the commit being dispatched:

```json
{
  "schema": 1,
  "prepare": [
    ["bun", "install", "--frozen-lockfile"]
  ]
}
```

- `schema`: exactly `1`. An unknown key is a refusal.
- `prepare`: optional; a list of commands, run in order. Each command is a
  non-empty list of strings, an argv with no shell: no expansion, no
  pipes, no redirection. No string is empty or holds a NUL. An absent
  `prepare`, or an empty list, prepares nothing.
- File absent at the base commit, that is, the commit's root tree read
  successfully with no `.demerzel.json` entry: no preparation, as before
  revision 0.15. The entry must be a regular file (mode `100644` or
  `100755`).
- An entry of another type, such as a symlink, a directory or a submodule, a
  Git error reading the tree or the blob, a file that is not JSON, or one
  that breaks any rule above is the refusal `project-config-invalid`,
  before the first effect. The message names the file, the commit and the
  rule, never the values.
- The commands are recorded in `recorded`, with the commit they came from,
  before the first effect, and are never read again for the same task.

Run by the core, after the worktree exists and before the session opens.
Since revision 0.26, step 1 creates the task repository of section 2.7.2
instead of a worktree, with the same rules on hooks, filters, the project
lock and failures, and step 6 adds the checks listed there:

1. For a legacy task, the core creates the branch and the worktree for
   every harness with
   `git -C <project> -c core.hooksPath=<an empty folder> worktree add -b <branch> <path> <commit base>`,
   and records both in `created`. A policy task never uses `worktree add`:
   it runs the creation sequence of section 2.7.2 instead. No Git hook runs, so `.demerzel.json` is
   the one declared place for setup; checkout filters, such as a Git LFS
   smudge, still run as configured, because they are part of what checking
   out the commit means. A filter's command comes from the user's Git
   configuration, not from the commit, which only names the filter in
   `.gitattributes`. It runs under the project lock with no time limit of
   Demerzel's own, as with `herdr worktree create` before revision 0.15. Its
   output is part of Git's own output, which the core captures from
   `git worktree add` like from any Git call, outside `prepare.log`, and
   never prints. A failing filter fails `git worktree add`, and the task
   goes to `launch-failed` with what exists in `created` and the summary of
   Git's error in the reason, as for any Git failure. Before revision 0.15 the backend created them, in
   a different way per harness, with the project's hooks.
2. It records `prepare_started_at` and releases the project lock, keeping
   the task lock (section 2.3).
3. It runs each command with the worktree as its cwd, stdin from
   `/dev/null`, Demerzel's own environment, and its own process group,
   recording the group's ID before the command starts. The
   program is found on `PATH`, or, when it holds a `/`, relative to the
   worktree. Standard output and error go, in order, to
   `logs/<id>/prepare.log` in the project's registry, with one header line
   per command giving its index; nothing goes to Demerzel's own output.
4. A command is done when its leader exits and its process group is
   empty. If any process of the group is left, the group receives
   `SIGTERM`, then `SIGKILL` 5 s later, and the command fails with "left
   processes running", whatever its exit code. A process that leaves the
   group, as with `setsid`, is not seen.
5. It stops at the first command that exits with a code other than `0`, is
   ended by a signal, cannot start, or leaves processes running. The whole
   preparation, all commands together, has a fixed limit of 10 minutes;
   past it, the running command's group receives `SIGTERM`, then `SIGKILL`
   5 s later, and the preparation fails with the time limit as its reason,
   whatever the command's exit code after the signal; no later command
   runs, and the identity check does not run.
6. It checks that the preparation kept the task's identity: the branch
   still points to the base commit, and the worktree's `HEAD` is that
   branch at that commit, for both harnesses. Untracked and ignored files,
   such as installed dependencies, are allowed. If it does not hold, the
   preparation failed.
7. It takes the project lock back and records the outcome: each command run
   with its exit code or signal and its duration, and the log path.

A failed preparation takes the task to `launch-failed`, with `created`
listing the branch and the worktree, both kept for the human to inspect,
and no session or agent started. `dispatch` exits with `1`. For a command
that failed, the reason names its index and program, its exit code, signal,
"left processes running" or the time limit, and the log path, never the
log's content. For a failed identity check, every command having
succeeded, the reason names the invariant that broke (the branch moved off
the base commit, `HEAD` on another branch, `HEAD` detached, or `HEAD` off
the base commit), with the commits involved, and the log path.

An interrupted preparation, such as a `dispatch` killed while a command
runs, leaves the task in `launching` with `prepare_started_at` and its task
lock free; the recovery of section 2.3 takes it to `launch-failed` with the
branch and the worktree in `created`. A command still running from the
killed `dispatch` is not stopped by the recovery, and `close` keeps its
behavior; the recovery's reason names the recorded process group, so the
human can check whether it is still running before discarding the
worktree.

The preparation does not change what the request carries (section 2.2), but
it runs commands from the project with the user's environment, with the
network access those commands use; section 6 covers it.

### 2.7 Harness permission policy

Since revision 0.26, revised in 0.27, for
[faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102). This
section turns decisions 1 to 14 of the Frame's "Harness permission policy"
into behavior. It applies to every task recorded with `policy: 1`. A task
recorded without it is a legacy task (2.7.9). The probes that ground it are
in the
[research record](verification/2026-12-11-102-harness-policy-research.md)
and its addendum of 2026-12-12; what was not yet proved is listed in 2.7.10
and is proved before the Build that depends on it.

The policy protects the owner's machine and credentials from the agents
Demerzel launches (Frame decision 10). It does not judge whether a product
is safe for its users, which stays with Radiant's verification, and it does
not keep what an agent reads from leaving over the open network (Frame
decision 4): a task whose contents must not leave uses Radiant's egress
authorization. The risks Frame decision 14 accepts are outside it.

The Build lands in two increments (owner, 2026-12-12; Plan increments 18
and 19). Until increment 19, a policy task keeps the worktree of section
2.6, and sections 2.7.2 and 2.7.12 do not apply yet. A write role's
writable set then also holds what a commit writes in the main
repository's `.git`: `objects`, the task's branch ref and its log, and the
task's `worktrees/<name>` folder. A script can therefore still damage
objects other branches use, which increment 19 removes. Before any
owner-side Git (2.7.11) on such a worktree, Demerzel checks that its `.git`
file still points to the task's `worktrees/<name>` folder and that the
folder holds no `config.worktree`. Everything else in this section applies
from increment 18.

#### 2.7.1 What a launched agent may do

The policy holds four rules (Frame decision 3), each by a native control of
the harness and an outside observation in acceptance (section 7, item 15):

1. The agent writes only to its task folders.
2. No credential of the owner is reachable by the agent.
3. The agent cannot turn its sandbox off.
4. Demerzel refuses to launch when a harness cannot apply its
   configuration.

Demerzel computes three sets for each task before the first effect and
records them in `recorded` under `policy`:

- **Writable** (`writable`): in a write role, the task repository (2.7.2),
  the return folder (2.7.3) and the task's temporary folder,
  `<project registry>/tmp/<id>/`. In a read role, only the return folder and
  the temporary folder. Nothing else, including the main checkout, its
  `.git`, other tasks' folders and every shared temporary folder: `/tmp`
  and `/private/tmp`, the macOS user temporary folder under
  `/var/folders` and `/private/var/folders`, and a harness's own shared
  folder such as Claude Code's `/tmp/claude-<uid>` (Frame decision 13).
  The temporary folder is the agent's `TMPDIR`. `dispatch` refuses with
  `policy-path` when the project registry, after every symlink, lies under
  a shared temporary folder, since the writable set would then include
  it.
- **Unreadable** (`unreadable`): `~/.ssh`, `~/.gnupg`, `~/.aws`, `~/.netrc`,
  `~/.config/gh`, `~/.git-credentials`, `~/.config/git/credentials`,
  `~/.docker`, `~/.npmrc`, `~/.config/gcloud`, `~/.azure`, `~/.kube`,
  `~/.claude`, `~/.claude.json`, `~/.codex`, `~/.gemini`,
  `~/Library/Keychains`, `/Library/Keychains`,
  `~/Library/Application Support`, `~/Library/Cookies`,
  `~/Library/Containers`, `~/Library/Group Containers`, and every `.env*`
  file except `.env.example` under the main checkout and the task
  repository (Frame decision 4). Denying the Keychain folders turned a
  lookup of the owner's `gh` token from readable into "not found" on Codex
  and Claude Code, with Git still working. The harness process itself still
  reads its own credential, because only the agent's tools run under the
  policy.
- **Network** (`network`): open for Claude Code and Codex, none for agy
  (Frame decision 12). Unix sockets are blocked on every harness, because
  the SSH agent listens on one: Claude Code and agy block them by default,
  and Codex is configured to allow none (2.7.4).

The bans of Frame decision 3 hold by their effect. `sudo` is refused by the
operating system inside all three sandboxes (`Operation not permitted`).
A recursive removal and a push to a local repository outside the task fail
on the writable set. A change to a remote repository with the owner's
authority needs a credential, which the unreadable set, the environment
(2.7.4) and the socket block keep out of reach; a push with no credential
is in the same class as the open network. The guard denies the direct
commands as a second layer (2.7.5).

Every role on every harness runs with no human intervention: what the
policy allows runs without asking, and what it does not allow is denied
with a reason, never turned into a question. Demerzel never passes a flag
that bypasses a sandbox, an approval or hook trust (Frame decision 7).

The policy holds in two layers. The hard layer is each harness's sandbox
together with its permission rules (2.7.4), which bind the subprocesses an
agent starts. The second layer is Demerzel's guard (2.7.5), which sees only
the tool call the model makes and denies it with a reason the model can
read, so a mistake is stopped early and explained.

#### 2.7.2 Task repository

A policy task works in a Git repository of its own, not in a worktree of
the main checkout, so that no shared Git state is writable (Frame decision
5, confirmed by the owner on 2026-12-11). Its path stays
`<project registry>/worktrees/<id>`, and the record and the JSON view keep
calling it `worktree`.

Creation replaces step 1 of section 2.6, with the same rules on hooks,
filters, the project lock and failures:

1. `git -C <main checkout> -c core.hooksPath=<empty folder> branch <branch> <base commit>`.
   The branch in the main repository is the task's mirror. It also keeps
   the base commit reachable, so that a `git gc` in the main repository
   never removes objects the task repository borrows.
2. `git -c core.hooksPath=<empty folder> clone --shared --single-branch --branch <branch> --no-tags --template=<empty folder> -- <main checkout> <path>`.
   `--shared` makes the task repository read the main repository's objects
   through `objects/info/alternates` instead of copying or hard-linking
   them. A hard link would let an agent truncate a file the main repository
   also uses, so a plain local clone is not acceptable. `--template` keeps
   the user's Git template hooks out of the task repository.
3. `git -C <path> remote remove origin`, so the task repository has no
   remote and no remote-tracking refs.
4. Both resources enter `created` as one resource
   `{ kind: "repository", path, branch }`, after the step that creates each.

The identity check of section 2.6, step 6, and the launch postcondition
check, in addition to what they check today: the task repository's
`objects/info/alternates` holds exactly the real path of the main
repository's `objects` folder, the repository has no remote, and the
mirror branch in the main repository still points to the base commit.

Bringing the work back: `collect` (section 4) runs, under the task lock,
`git -C <main checkout> -c core.hooksPath=<empty folder> fetch --no-tags --no-write-fetch-head <path> +refs/heads/<branch>:refs/heads/<branch>`.
The `+` is safe because the mirror branch belongs to the task, and it
covers an agent that rebased between two collections. `--no-tags` leaves
any tag the agent created in its own repository. Git refuses to update a
branch checked out in the main checkout; `collect` then fails as described
in section 4.

The task's tip is the tip of its branch in the task repository while that
repository exists, and the mirror branch otherwise. The dependency rule of
section 5 and `units` use the task's tip, so a dependency whose work was
never collected stays pending even though its mirror branch, still at the
base commit, is an ancestor of any later base.

#### 2.7.3 Return folder and delivery

The return file moves out of the work area (owner, 2026-12-11), so that a
read role's task repository is entirely read-only and every harness can
grant the return with a plain folder grant.

- The agent writes its return to
  `<project registry>/returns/<id>/<basename of returnPath>`. The folder is
  created empty by `dispatch` before the session, and the request (section
  2.2) carries the absolute path of that file instead of `returnPath`.
- `report` is `present` when that file is a regular file whose real path,
  after every symlink, stays inside the return folder. `collect` reads it
  through one descriptor opened without following a symlink and checks
  with `fstat` that it is still a regular file, so an entry swapped after
  the presence check is not followed, and delivers the bytes it read.
- `collect` delivers the return to `<caller checkout>/<returnPath>`, where
  the caller checkout is the root of the checkout `collect` runs from
  (`git rev-parse --show-toplevel`). Delivery writes a temporary file in
  the destination folder and renames it, creates missing parent folders
  inside the checkout, refuses a destination or parent that is a symlink or
  resolves outside the checkout, and requires the destination to be ignored
  by Git in that checkout (`git check-ignore`). For a Radiant unit this is
  `.radiant/reports/<unit>.md`, where Radiant expects reports.
- In a read role, `collect` also checks that the task repository did not
  change: its `HEAD` is still the task branch at the base commit, and
  `git status --porcelain` equals the one the core records at the end of
  the preparation (section 2.6, step 7), so files a preparation leaves are
  not taken for the agent's. Changes to ignored files are not seen, which
  is why this check is a further layer and the sandbox is the barrier
  (Frame decision 6).

#### 2.7.4 Launch on each harness

Every launch writes the harness's settings under `logs/<id>/`, outside the
task repository, records their SHA-256 in `preparation` before the tab
opens, and checks the digest again at the launch postcondition and at
`resume`, as agy's settings are checked since TC-0006.

**Environment.** A herdr tab inherits the server's environment, and
`--env KEY=` only blanks a variable. After `tab create` and before
`agent start`, Demerzel sends to the tab's shell, with
`herdr pane run <pane> <line>`, one fixed line that unsets every variable
whose name is not in the allowlist below, and sets the policy's values. It
waits for the shell prompt before `agent start`, which the research saw
fail once with `agent_pane_busy` right after a `pane run`. The allowlist:
`HOME`, `USER`, `LOGNAME`, `SHELL`, `PATH`, `TERM`, `COLORTERM`, `LANG`,
`LC_*`, `HERDR_*`, and the policy's own `TMPDIR` (the task's temporary
folder) and `DEMERZEL_TASK` (the task ID). Values travel on the herdr
command line and are recorded, so the allowlist holds no secret. The tab's
`TMPDIR` is the task's temporary folder on every harness, never `/tmp`.

**Folder trust.** No harness opens at a dialog:

- Codex receives `-c 'projects={"<task repository>"={trust_level="trusted"}}'`,
  which trusts the folder for that session without writing to `~/.codex`.
- agy receives `trustedWorkspaces: [<task repository>]` in its settings.
- Claude Code keeps starting at the main checkout, which the owner trusts
  once per project, and enters the task repository through `--worktree`
  and the `WorktreeCreate` hook that prints its path (section 2.5). P1 in
  2.7.10 proves this with a task repository and the sandbox; if it fails,
  the owner decides again before the Build.

**Claude Code.** Arguments after `--`:
`--worktree <name> --settings <logs/<id>/claude-settings.json> --setting-sources project --strict-mcp-config --permission-mode dontAsk --model <id> [--effort <level>]`.
The settings file holds:

- `permissions`: `allow` for `Bash`, `Read`, `Glob`, `Grep`, `WebFetch`,
  `WebSearch` and `Edit`/`Write` under each writable path; `deny` for
  `Read`, `Edit` and `Write` under each unreadable path. In `dontAsk`, a
  call no rule allows is denied without asking.
- `sandbox`: `enabled`, `autoAllowBashIfSandboxed`, `failIfUnavailable`
  true and `allowUnsandboxedCommands` false; `filesystem.allowWrite` the
  writable set, `filesystem.denyRead` the unreadable set, and
  `filesystem.denyWrite` the main checkout in every role, the task
  repository in a read role and Claude Code's shared folder
  `/private/tmp/claude-<uid>` with its `/tmp` alias, because the sandbox
  lets a session write its working folder and sets the shell's `TMPDIR`
  to that shared folder, and the research saw `denyWrite` win over both;
  no `network.allowUnixSockets` entry; and `network.allowedDomains: ["*"]`,
  which left the network open in the probes of 2026-12-12. P2 proves that
  rule under `dontAsk`; if it does not hold, the owner decides again
  before the Build.
  The shared-folder deny made each command print an error about its
  working-folder file there and once reported a successful script as exit
  1; P1 settles whether that misleads the agent, and a shared folder that
  must stay writable is an exception only the owner can approve (Frame
  decision 13).
- `hooks`: the `WorktreeCreate` hook of section 2.5, a `SessionStart` hook
  that records the guard's heartbeat, and a `PreToolUse` hook with matcher
  `*` that runs the guard.

The research showed the sandbox covering Bash only, and the `Read` tool
blocked by the permission rules, which is why both layers are set.
`--setting-sources project` keeps the project's instructions and skills
(`CLAUDE.md`, `.claude/skills/`); without it they are not loaded. The
project settings files it would also load are refused by 2.7.6.

**Codex.** Arguments after `--`, in this order:
`-c check_for_update_on_startup=false --model <id> [-c model_reasoning_effort=<level>] -c approval_policy=never -c features.hooks=true -c default_permissions=demerzel -c 'permissions.demerzel.filesystem={...}' -c permissions.demerzel.network.enabled=true -c 'projects={...}' -c 'hooks.SessionStart=[...]' -c 'hooks.PreToolUse=[...]' -c 'hooks.state={...}'`
and one `-c mcp_servers.<name>.enabled=false` per MCP server of the owner's
configuration. The filesystem table maps `":root"` to `read`, each writable
path to `write`, the task repository's `.git` to `write` in a write role
(Codex protects a `.git` inside a writable root), and each unreadable path
to `deny`. `:tmpdir` follows the tab's `TMPDIR`, which is the task's
temporary folder, so Codex writes no shared temporary folder. The profile
also sets `-c 'permissions.demerzel.network.allow_unix_sockets=[]'`, since
the research reached the SSH agent socket with the network on; P11 proves
the key. Hooks passed by `-c` come from the source
`/<session-flags>/config.toml` and run only once trusted, so `hooks.state`
carries, for each of Demerzel's hooks, the key
`/<session-flags>/config.toml:<event>:<group>:<handler>` with its
`trusted_hash`, computed as Codex computes it: `sha256:` and the SHA-256 of
the compact JSON, keys sorted, of `{event_name, matcher, hooks: [handler]}`,
the handler being `{type, command, timeout, async}` and an absent matcher
omitted. The same table sets `enabled=false` for every hook the owner's
Codex configuration declares, which Demerzel lists from `$CODEX_HOME`
(default `~/.codex`) outside the sandbox and records. A `-c` override makes
Codex run in embedded mode, without its shared background server.

**agy.** Read roles only (Frame decision 12). `dispatch` refuses a write
role routed to agy with `harness-role`, and Radiant routing skips agy for a
write unit with that reason (section 3). Arguments after `--`:
`--settings <logs/<id>/agy-settings.json> --model <id>`, with no `--mode`.
The settings hold:

- `agentMode: ""`, agy's Default mode. Its default since 1.5.7, Auto,
  approves `BypassSandbox` and the creation of files outside the workspace
  with no human, so Demerzel always sets Default; the code before this
  revision set `auto`.
- `allowNonWorkspaceAccess: false`, `enableTerminalSandbox: true` and
  `trustedWorkspaces: [<task repository>]`, without which the interactive
  launch stops at a trust dialog.
- `permissions.allow`: `read_file` on the task repository, the return
  folder, the temporary folder, the main repository's `objects` folder
  (without it the task repository cannot read its borrowed objects) and,
  for a Radiant unit, the Radiant checkout at the pin; `write_file` on the
  return folder and the temporary folder.
- `permissions.deny`: `command(*)`, `read_url(*)`, `execute_url(*)` and
  `mcp(*)`; `write_file` on the task repository, `/tmp` and `/private/tmp`;
  and `read_file` on each unreadable path the read grants contain, such as
  `.env*` files (P3).

agy applies deny before ask before allow. With every command denied, agy
has no shell and no `BypassSandbox` path: on 2026-12-12 shell, `python3`
and bypass attempts were denied by the rules with no prompt, a write
outside the allowed folders was refused, and a critic still produced its
return through file tools, headless and in an interactive herdr launch.
The brief therefore carries any diff or command output the unit needs
(section 3), and a unit that must run commands is routed to Claude Code or
Codex. A `command(...)` allow is never used, because agy also lets it run
outside the sandbox. In headless mode agy denies a permission it cannot ask
for; in the interactive launch it opens a dialog, which the guard (2.7.5)
answers with a denial.

agy loads hooks only from `<workspace>/.agents/hooks.json` or the owner's
global configuration, and `--settings` carries none, so the guard's hook
definition is installed into `<task repository>/.agents/hooks.json`,
pointing to `demerzel guard` outside the repository, excluded through the
task repository's own `.git/info/exclude`, unwritable by the agent because
the task repository is read-only to it, and checked by digest at launch and
`resume`. The owner's global agy settings
(`~/.gemini/antigravity-cli/settings.json`) may merge with `--settings`;
P5 settles it. Since 2026-12-12 they hold no permission rules.

agy has no shell under the policy, so the shell shim of
[faelplg/demerzel#81](https://github.com/faelplg/demerzel/issues/81) is not
needed, and no agy launch writes one.

**Launch postcondition.** Besides the checks of section 2.5, for Claude
Code and Codex the guard's `SessionStart` heartbeat must exist in
`logs/<id>/guard.log` once the agent is ready. Without it, the guard is not
running, for example because a Codex release computes hook trust another
way, and the task goes to `launch-failed` before the request is sent.

herdr 0.9.5 reports an agy session waiting at a dialog as `done`. A task
whose agent is `done` or `idle` without a present return is a failed unit:
`status` and `wait` report `report: absent` with the diagnostic
`ended-without-return`, and Demerzel never answers a dialog (Frame decision
9).

#### 2.7.5 Guard

The guard belongs to Demerzel (Frame decisions 1 and 8): versioned and
tested in this repository, the same rules for every harness. It is the
hidden command `demerzel guard --task <id>`, run by each harness's
pre-tool hook. It reads the hook's JSON from standard input, the task's
recorded policy from `logs/<id>/policy.json`, and writes its decision in
the harness's format:

| Harness | Payload read | Deny | Allow |
| --- | --- | --- | --- |
| Claude Code, Codex | `tool_name`, `tool_input` | `hookSpecificOutput` with `permissionDecision: "deny"` and the reason | no output; the sandbox and permission rules decide |
| agy | `toolCall.name`, `toolCall.args` | `{"decision": "deny", "reason": ...}` | no output; the settings decide |

Decision order, first match wins. It keeps the order and the hard denies of
the owner's agy guard it replaces:

1. A payload it cannot parse: deny ("fails closed").
2. Hard denies, in any command of a chain: `sudo`; `rm` with both a
   recursive and a force flag; `git push`; `security` (the Keychain); and,
   on agy, any call with `BypassSandbox` true (Frame decision 12).
3. Any path argument or command text that names an unreadable path or the
   task repository's `.agents/`: deny.
4. A file tool that writes outside the writable set, and on agy any call
   its settings do not allow: deny. The guard mirrors the harness's own
   rules here so that a call agy would turn into a dialog in the
   interactive launch is denied with a reason instead. The guard never
   answers `allow`, because on agy a hook's decision can override a
   settings `deny` (Tecbot saw a hook's `force_ask` turn one into a prompt
   on agy 1.5.23). A user or workspace hook fails open on agy, so a guard
   that crashes or times out leaves the settings in charge: a denial
   headless, a dialog interactively, which is a failed unit (2.7.4) and
   never an escape.
5. Git that changes state outside the task's own branch: `stash`, `tag`,
   `branch` with `-d`, `-D`, `-f`, `-m` or `-c`, `update-ref`,
   `symbolic-ref`, `remote`, `config`, `worktree`, `reflog expire`,
   `gc --prune`, `replace`, `notes`: deny. In the task repository these
   cannot reach the main repository, but they leave the task in a state
   `collect` does not expect.
6. In a read role, a command that writes, such as `git commit`, `git add`,
   `git apply` or a redirection into the task repository: deny.
7. Otherwise: no opinion.

Each decision appends one line to `logs/<id>/guard.log` with fixed fields
only: time, harness, tool name, decision and the number of the rule that
decided. Command text, arguments, file contents and the payload are never
written, so no masking is needed. A log write that fails does not change
the decision. The log is kept with the task's other logs, and its
retention follows
[faelplg/demerzel#110](https://github.com/faelplg/demerzel/issues/110).

The owner's guard, its tests, `hooks.json` and installer leave
`~/.local/share/tecbot-agy/` only after Demerzel's guard is in force and
tested, and the folder is removed only after Tecbot confirms nothing
outside Demerzel uses it (Frame decision 8). The auto-approve allowlist and
its flag go: under containment nothing inside the task repository waits
for approval. No project declares command allowances in `.demerzel.json`
(Frame decision 8, amended on 2026-12-12).

#### 2.7.6 Harness configuration from the repository

A repository's own harness configuration never applies to a Demerzel task
(owner, 2026-12-11). Instructions and skills still do. Before the first
effect, `dispatch` lists the base commit's tree and refuses with
`repository-harness-config` when it holds any of:
`.claude/settings.json`, `.claude/settings.local.json`, `.codex/config.toml`,
`.codex/hooks.json`, `.agents/hooks.json`, `.agents/settings.json`. For
Claude Code, which starts at the main checkout, it also refuses when the
main checkout's working tree holds `.claude/settings.json` or
`.claude/settings.local.json`, tracked or not. The message names every file
found and why it matters; `next` says to remove it from the project or the
main checkout and dispatch again. The `.mcp.json` of a project is not
refused, because `--strict-mcp-config` and Codex's own configuration leave
it unused. A committed preparation command can create these files after
that check, so after the preparation and before `agent start` the core
looks again for every listed path in the task repository's working tree,
tracked, untracked or ignored, and, for Claude Code, in the main checkout.
A file found then fails the launch (`launch-failed`, reason
`repository-harness-config`) before the agent starts, since effects already
exist. Accepting a reviewed file is a later decision, for example a
digest the owner records in `.demerzel.json`.

#### 2.7.7 The owner's personal configuration

Demerzel's policy replaces the owner's personal permissions, sandbox,
hooks and MCP servers for the tasks it launches, and leaves the owner's
own sessions untouched: it writes nothing to `~/.claude`, `~/.claude.json`
or `~/.codex`. Claude Code excludes the user's settings through
`--setting-sources project`; Codex disables the owner's hooks and MCP
servers per session (2.7.4). The owner's personal instructions, such as a
global `CLAUDE.md` or `AGENTS.md`, are not permissions; where a harness
loads them without loading personal permissions they stay, and P7 records
where they do not. For agy, Demerzel's `--settings` carries the policy,
and P5 records whether the owner's global agy settings merge into it.

#### 2.7.8 Harness versions and `doctor`

The policy's minimum versions are Claude Code 2.1.332, Codex 0.175.0 and
agy 1.5.27, the versions probed. `dispatch` reads the routed harness's
version with its fixed `--version` argv, through the process boundary of
section 6, before the first effect, and refuses with `harness-version`
below the minimum or when the reply does not parse. A newer version
launches and `doctor` warns that the policy was not accepted on it, until
acceptance (section 7, item 15) runs on it. The owner accepted on
2026-12-12 the risk that a renamed or removed setting stops applying in
between (Frame decision 14); Demerzel sets every setting it depends on
explicitly, so a changed default does not reach a task.

`doctor` adds, per harness: the version against the minimum; the guard
command resolving to this Demerzel; the Codex hook trust computation
against a fixed known value; and the environment allowlist.
It reports configuration and prerequisites; only the smoke shows effective
enforcement (Frame decision 9).

#### 2.7.9 Tasks and configuration from before the policy

- A task without `policy` is a legacy task and is history. `status`,
  `wait`, `collect` and `close`, including `--discard-worktree`, keep
  their pre-0.26 behavior on it: the return inside the worktree and
  `git worktree remove`. `resume` refuses it with `legacy-task`, so no
  agent goes back to work under the old permissions. No task was open when
  the policy was decided.
- In `herdr.launch.agy`, the keys `guard_dir`, `trusted_workspaces`,
  `auto_approve_allowlist`, `path_prepend` and `env` no longer have an
  effect, and the block is no longer required for agy support. They are
  accepted and ignored, and `doctor` warns naming each one, so an existing
  configuration keeps working until the owner removes them; a later
  revision may refuse them. `env` is ignored because the tab's environment
  is the allowlist of 2.7.4 (Frame decision 7); the owner's configuration
  has no agy block (Tecbot, 2026-12-12). The tab variables `TECBOT_AGY_*`
  are no longer set.

#### 2.7.10 To prove before the Build that depends on it

Only probes whose result changes the design remain here; acceptance of the
whole policy is the matrix of section 7, item 15. Each probe runs against
decoys on the installed versions, observes the result from outside the
harness, and is recorded in a verification report. A probe that fails
stops its part of the Build and goes back to the owner.

| ID | What | Why |
| --- | --- | --- |
| P1 | Claude Code enters a task repository from the trusted main checkout through `--worktree` and the printing hook, under the sandbox, with no dialog; and, with two disposable tasks, whether the shell can write `/tmp/claude-<uid>` or a sibling task's folders, keeps its working folder across calls and reports exit status truthfully under the shared-folder deny | Folder trust without writing to `~/.claude.json`; Frame decision 13 |
| P2 | Claude Code's sandbox network rule that leaves the network open under `dontAsk`, with Unix sockets still blocked | Frame decision 3 keeps the network open |
| P3 | `.env*` denial by pattern on each harness, including an agy `read_file` deny inside a broader read grant | The unreadable set names a pattern, not only folders |
| P4 | A synthetic Keychain item, a synthetic SSH agent socket and synthetic credential files on each harness, each with a positive control outside the sandbox and a missing-item control | Rule 2 shown by effect, not by one lookup's exit code |
| P5 | Whether the owner's global agy settings merge into `--settings`, and whether `read_url(*)`, `execute_url(*)` and `mcp(*)` deny agy's web, browser and MCP tools | agy's tool surface besides the shell and files |
| P6 | The interactive agy launch through herdr in a read role with the guard healthy, absent and timed out: zero prompts while healthy, a denial with the guard's reason, and a dialog without an escape otherwise | The deny-only guard and the failed-unit rule of 2.7.4 |
| P7 | Which personal instruction files each harness loads under the policy | 2.7.7 |
| P8 | The environment line in `zsh` and `bash` tab shells, followed by `agent start`, with synthetic markers in the server's environment | 2.7.4 |
| P9 | Codex plugins of the owner's configuration disabled per session by `-c` | Plugins can carry hooks and MCP servers |
| P10 | The guard's `SessionStart` heartbeat written by interactive Claude Code and Codex before they are ready | The launch postcondition of 2.7.4 |
| P11 | Codex's `permissions.<profile>.network.allow_unix_sockets` set to none blocks the SSH agent socket with the network on | Rule 2 on Codex |

#### 2.7.11 Owner-side Git on a task repository

A write role can change its task repository's `.git`, and Git runs
commands that a repository's configuration names, such as
`core.fsmonitor` during an index refresh, a `filter.<driver>.clean` or a
`diff.<driver>.textconv`. Demerzel runs Git on a task repository outside
any sandbox: in `collect`, the dependency rule, `units`, the read-role
check and `close`. So before each such run it reads the task repository's
`.git/config`, and any `config.worktree`, as data and refuses with
`task-repository-config`, naming the keys, when it holds a key outside
this allowlist: `core.repositoryformatversion`, `core.filemode`,
`core.bare`, `core.logallrefupdates`, `core.ignorecase`,
`core.precomposeunicode`, `branch.<task branch>.*`, and the
`user.name` and `user.email` an agent sets to commit. Each run also passes
`-c core.fsmonitor=false -c core.hooksPath=<empty folder>`, sets
`GIT_CONFIG_NOSYSTEM=1` and an explicit environment of `HOME`, `PATH` and
`LANG` only, and `fetch` passes `--no-recurse-submodules`. Tests use inert
canaries that record any helper they would have run.

#### 2.7.12 Lifecycle requirements carried from the critiques

The critiques of PR #111 found states in which the task repository's
lifecycle can lose or misattribute work. The Build's Task Contract carries
each as an acceptance criterion, tested with real disposable Git
repositories and an interruption at every boundary:

- Creation records the mirror branch and the clone as separate stages, so
  recovery tells a branch without a clone from a partial clone and from a
  foreign or replaced resource.
- `collect` records the collected commit and the return's SHA-256 with the
  collection, updates the mirror only to that commit, and leaves the task
  record consistent if it fails between the fetch, the delivery and the
  record; a repeated `collect` names what it delivered.
- The base commit stays reachable for the task's whole life, even after the
  mirror moves, through a ref of its own under `refs/demerzel/`.
- The dependency rule and `units` use the recorded collected commit of a
  closed task, and the task repository's tip only while it exists.
- The read-role check and discard compare content, not porcelain text:
  the index and file hashes against the baseline recorded after
  preparation, untracked files, a detached `HEAD`, refs other than the task
  branch, and a return not yet delivered.
- Discard removes the repository, return and temporary folders as stages,
  and a retry after a partial discard completes it.

## 3. Integração Radiant

Vive em `src/radiant/`, depende do núcleo e é a única entrada do primeiro
incremento.

1. **Projeto.** Raiz do checkout chamador (`git rev-parse --show-toplevel`),
   que precisa ter `.radiant.json`.
2. **Gate de pin.** Executa
   `python3 <radiant.root>/validators/check_project.py <raiz>`. O gate
   compara o pin com o único checkout Radiant da máquina, então o consumidor
   precisa estar no mesmo pin desse checkout. Os validators rodam com
   `PYTHONDONTWRITEBYTECODE=1`, para não gravar bytecode no checkout Radiant.
   Cada um tem o próprio protocolo:

   | Validator | Sucesso | Erro de domínio | Qualquer outra coisa |
   | --- | --- | --- | --- |
   | `check_project.py` | saída `0` com linha `PASS:` no stdout | saída `1` com linha `HOLD:` no stderr, que vira `pin-mismatch` com essa linha na mensagem | `validator-failed` |
   | `check_dispatch.py` | saída `0` com o JSON prometido | saída `1` com `{"errors": [...]}`, item 5 | `validator-failed` |

   "Qualquer outra coisa" inclui outra saída, encerramento por sinal,
   `python3` ausente e texto fora do formato prometido. O pin que o gate
   validou é o commit da linha `PASS:` (`PASS: Radiant <commit>;` na revisão
   fixada no pin), e uma linha `PASS:` sem ele está fora do formato. A
   integração nunca relê o `.radiant.json` do checkout chamador depois do
   gate. Os arquivos que a integração lê direto do checkout Radiant
   (`agents.json`, `capabilities.json` e `provides.json`) fora do formato
   também são `validator-failed`: o checkout não é o que o pin promete.
   No pin atual, o gate também lê a seleção opcional de stack pack no
   `engineering_profile`, fora de blocos cercados de código. Uma seleção
   conhecida acrescenta `Stack pack: <id>.` à linha `PASS:`, preservando o
   prefixo usado pela integração. Sem seleção, com `none` ou com Profile
   nulo, não há sufixo. Seleção desconhecida, repetida ou malformada, ou
   Profile ilegível, produz `HOLD:` e, na integração, `pin-mismatch`, sem
   efeitos. O checkout Radiant precisa incluir `engineering/stacks/README.md`.
   O gate não valida as seções nem os overrides do Profile.
3. **Base.** `--base <ref>`, ou o branch atual do checkout chamador; em HEAD
   destacado, o commit de HEAD. A base é resolvida para um commit e os dois são
   gravados; uma base que não resolve para um commit é `task-invalid`, como
   no núcleo. O `.radiant.json` lido do commit base precisa ser um objeto JSON
   com o mesmo `radiant_revision` que o gate validou no checkout chamador; se
   falta, não é JSON, não tem a chave ou diverge, a recusa é `pin-mismatch`.
   Do resto desse mapa, a integração só usa `contracts`, conferido no item 4.
   Assim o pin validado vale para a árvore que será despachada; o gate
   completo só roda no checkout chamador. A base é
   resolvida uma vez só: a tarefa entregue ao núcleo leva esse commit em
   `base`, e a ref pedida vai em `provenance` como `base_ref`, para que o
   núcleo lance o commit que a integração validou mesmo que o branch ande no
   meio.
4. **Contrato.** O prefixo do ID (`TC-0025` em `TC-0025.1`) localiza o arquivo
   `TC-0025-*.md` no diretório `contracts` do `.radiant.json` do commit base;
   precisa haver exatamente um, e o `*` aceita também o sufixo vazio. Um ID
   fora de `TC-NNNN.N` é `unit-not-found` antes do gate, sem rodar nenhum
   validator, porque sem o prefixo não há contrato a procurar. `contracts` ausente, nulo ou fora de um path
   relativo dentro do repositório, como no `check_project.py`, também é
   `contract-not-found`. O contrato é lido do commit base, não do working tree, para
   que a sessão despachada veja o mesmo texto que foi validado. A ativação
   (`ACTIVE.md`) não é verificada: é texto livre, e ativar contrato é decisão do
   orquestrador.
5. **Unidades e regras.** O Radiant mantém o único corpo dessas regras, e o
   Demerzel não as reimplementa nem lê YAML. A integração chama
   `python3 <radiant.root>/validators/check_dispatch.py`, read-only:
   - `units -`, com o contrato do commit base na entrada padrão, devolve
     `{"units": [...]}` já lido pelo leitor restrito do Radiant;
   - `routing`, sem path, valida `$XDG_CONFIG_HOME/radiant/routing.json` (ou
     `~/.config/radiant/routing.json`) e devolve as regras;
   - saída `0` traz o valor em JSON; saída `1` traz `{"errors": [...]}`. Em
     `units`, vira `units-invalid`, e a mensagem traz só a contagem de erros e
     o comando que os mostra, porque os erros repetem valores do contrato
     (seção 6). Em `routing`, vira `routing-invalid` com os erros na
     mensagem, porque o `routing.json` é do usuário, não do contrato; salvo
     quando algum erro é de candidato sem adapter (`harness without an
     adapter`, texto da revisão fixada no pin): aí a recusa é
     `harness-without-adapter`, com os demais erros na mensagem. Os erros de
     `check_dispatch.py` são texto livre, sem código; por isso toda mudança
     de pin confere esse trecho contra `validators/dispatch_formats.py` da
     nova revisão;
   - cada `dispatch` executa no máximo uma vez o gate, uma vez `units` e uma
     vez `routing`, e para na primeira recusa.
   O novo `check_contract.py <contrato|-> [--profile <path>]` é uma checagem
   opt-in de estrutura do contrato, Engineering Check, práticas e critérios
   de aceite; a seção Owner decisions é exigida desde Template version 0.4.
   Não é chamado pelo Demerzel nem altera o gate de pin ou o de dispatch.
   `check_dispatch.py units` continua validando apenas o bloco de unidades,
   sem exigir essas seções do contrato.
6. **Roteamento.** Aplica às regras validadas a regra pedida por
   `--rule <id>`, ou `default` sem a flag:
   - The catalog reads each candidate's nonempty whitespace-free `cli`,
     unique nonempty string `efforts` (possibly empty), and each role's
     `access` (`read` or `write`). Missing/malformed facts are validator-failed;
     extra keys are ignored. After the gate and catalog read, prepareDispatch
     calls its backend factory once with both maps, routes using its
     harnessSupport, and returns that backend with the task. Earlier refusals
     build no backend. Unsupported candidates are skipped with the exact
     English reason from section 2.5, without adding a harness prefix;
     candidates lacking required provides are also skipped. Since revision
     0.27, an agy candidate is skipped for a unit whose role has write
     access, with the reason "agy holds only read roles (section 2.7.4)",
     and a read unit routed to agy gets in its brief the diff and any
     command output it needs, since agy has no shell. Candidato sem adapter Radiant já é erro
     de `check_dispatch.py`, que só aceita como adapter o diretório com
     `README.md`, `capabilities.json` e `provides.json`;
   - piso: a capacidade da unidade, ou, sem ela, a padrão do papel em
     `agents.json`, resolvido antes de olhar os candidatos. Capacidade
     efetiva: a do candidato quando presente, senão o piso. Candidato abaixo
     do piso, na ordem de `agents.json`, não é viável;
   - o primeiro viável vence; o modelo vem de
     `adapters/<harness>/capabilities.json`;
   - sem viável, recusa; se algum candidato só falhou por capacidade, a recusa
     traz `hold: true`, sem rebaixamento.
7. **Retorno.** `returnPath` é `.radiant/reports/<id>.md`, que precisa ser
   ignorado pelo Git no projeto (`git check-ignore`). Since revision 0.26,
   the agent writes `<id>.md` in the task's return folder, and `collect`
   delivers it to this path in the caller checkout (section 2.7.3), so the
   orchestrator always finds reports in one place.
8. **Pedido e branch.** Papel da unidade e pointers `radiant-root` (absoluto),
   `radiant-revision` (ref) e `contract` (relativo ao worktree). O ID da
   unidade vai no texto fixo como ID da tarefa. O branch é
   `branch_prefix + id`.
9. **Dependências e sobreposição.** `depends_on` e `writes` da unidade passam
   ao núcleo como `dependsOn` e `writes`.

## 4. CLI

Não interativo. Toda saída de máquina sai com `--json`; sem a flag, o mesmo
conteúdo em texto curto. Códigos: `0` ok, `1` achados ou estado pendente, `2`
recusa sem efeito.

In text mode, a refusal uses `Refusal <code>: <message>`, or
`Refusal <code> (hold): <message>` when `hold` is true. The next step appears
on the following line without a label. The command list starts with `Usage:`.

Envelope `--json` dos comandos de tarefas; `units` acrescenta os campos
descritos na sua subseção:

```json
{
  "ok": true,
  "command": "status",
  "tasks": [{ "id": "TC-0025.1", "lifecycle": "launched", "agent": "working", "report": "absent" }],
  "refusal": null
}
```

Cada tarefa traz também branch, base, worktree, IDs no herdr, harness, modelo,
esforço, `request_sent` e horários. Numa recusa, `"ok": false` e
`"refusal": { "code": "<código>", "message": "<o que houve>", "next": "<o que fazer>", "hold": false }`.

Matriz dos comandos que recebem ID. Toda linha também recusa ID sem tarefa
com `task-not-found`, e os comandos que falam com o backend recusam herdr
parado com `backend-unavailable`. Since revision 0.15, `resume`, `collect` and `close`
also refuse with `task-busy` a task whose lock another command holds
(section 2.3), before any check of the row.

| Comando | Aceita | Recusa, sem efeito |
| --- | --- | --- |
| `resume` | `launched` com `request_sent: false` | outro ciclo de vida: `wrong-lifecycle`; `request_sent` `true` ou `unknown`: `request-already-sent`; agente `lost`: `task-lost`; since revision 0.26, a task without `policy`: `legacy-task` |
| `status` | qualquer ciclo de vida | nenhuma além das comuns |
| `wait` | `launched` e `collected` | outro ciclo de vida: `wrong-lifecycle` |
| `collect` | `launched` e `collected`; não fala com o backend | outro ciclo de vida: `wrong-lifecycle` |
| `close` | `launched`, `collected` e `launch-failed`; `closed` só com `--discard-worktree` e worktree ainda presente, para repetir o descarte | agente `working`, com ou sem retorno: `task-working`; `closed` sem descarte pendente: `wrong-lifecycle`; foreign-agent label candidate: `tab-not-owned` |

### `demerzel dispatch <unit-id> [--rule <id>] [--base <ref>] [--human-approved] [--json]`

Todas as verificações da seção 5 rodam antes do primeiro efeito. As da
integração rodam primeiro, sem o lock, porque só leem objetos Git do commit
base, o checkout Radiant e arquivos do usuário, e não tocam o registro. As do
núcleo rodam depois, sob o lock do projeto. Workspace lookup of section 2.5
runs among those core refusals, after `agent-name-taken`. Depois, grava e executa na ordem
da seção 2.3: `recorded`, `launching`, branch and worktree, the preparation
of section 2.6 without the project lock, sessão, agente, envio e
`launched`.

- `0`: agente iniciado e pedido enviado; devolve a tarefa gravada.
- `1`: `launch-failed` (com `created`), including a failed preparation,
  agente bloqueado no startup
  (`request_sent: false`) ou envio sem confirmação (`request_sent: unknown`).
- `2`: recusa.

### `demerzel resume <id> [--json]`

Envia o pedido inicial gravado de uma tarefa `launched` com
`request_sent: false`, depois que o humano liberou o startup na aba. Só esse
pedido: o texto já está no registro e não é montado de novo.

Ordem, sob o lock: recusas da matriz; com o agente ainda `blocked`, sai com
`1` sem conferir nem enviar; senão, confere o lançamento (seção 2.5) e só
então grava `send_started_at` e envia. Uma falha do backend durante a
conferência é `backend-unavailable`, sem efeito, porque nada foi gravado
ainda. Uma conferência que não confere leva a tarefa a `launch-failed` e o
pedido não sai.

- `0`: pedido enviado.
- `1`: agente ainda `blocked`, pós-condição que não confere
  (`launch-failed`) ou envio sem confirmação.
- `2`: recusa da matriz acima.

### `demerzel status [<id>...] [--all] [--json]`

Sem IDs, lista as tarefas que não estão `closed`; `--all` inclui as
`closed`.

`status` não espera pelo lock nem grava nada. Since revision 0.15, for each
task in `recorded` or `launching` it tries that task's lock (section 2.3)
without waiting and releases it at once, opening an existing lock file
read-only, never creating or stamping one. With the task lock free, the task
was interrupted and shows `interrupted: true`; with it held, a `dispatch` is
running, possibly in its preparation, and the task shows as it is.

- `0`: leitura feita e nenhuma tarefa pede atenção.
- `1`: alguma tarefa `interrupted` ou `launch-failed`, ou `launched` ou `collected` com
  agente `blocked`, `unknown` ou `lost`, ou com agente `idle` e retorno
  `absent`.
- `2`: recusa da matriz acima.

### `demerzel units [--contract <path>] [--json]`

Lista todas as unidades do bloco `radiant-units`, na ordem do contrato,
inclusive as que ainda não têm tarefa. É uma leitura da integração Radiant;
o núcleo continua sem conhecer contratos. Usa o registro compartilhado do
projeto, como `status`, e inclui tarefas `closed` ao procurar correspondências.

**Contrato e base.** Resolve `HEAD` do checkout chamador uma única vez para
um commit, inclusive em HEAD destacado. Lê desse commit o mapa e o contrato,
sem incorporar alterações do working tree. Reutiliza o gate de pin e a
comparação do mapa do commit com o pin validado da seção 3, itens 2 e 3.
`radiant.root` e os protocolos dos validators são os mesmos do despacho.
O gate do checkout chamador roda primeiro e suas recusas têm precedência;
as regras abaixo se aplicam depois que ele passa.

- Com `--contract`, o path é relativo à raiz do checkout chamador, mesmo
  quando o comando é chamado de um subdiretório. Precisa ser um arquivo
  regular dentro de `contracts` do mapa desse commit, sem path absoluto,
  `..`, symlink ou escape do repositório. Normaliza `.` e separadores
  repetidos para o path relativo usado em `provenance.contract`.
- Sem a flag, lê do mesmo commit o arquivo indicado por `active_contract`
  no mapa. O pointer deve conter exatamente um link Markdown local para
  um arquivo `TC-NNNN-*.md`, resolvido em relação ao diretório do pointer,
  dentro de `contracts`. Não escolhe por data ou nome. Pointer ausente,
  nulo, ilegível, declarando `none`, sem link ou com mais de um destino de
  contrato é `contract-not-found`, com orientação para passar `--contract`.
  Isso só define o padrão da consulta; não verifica nem exige ativação no
  `dispatch`, que continua seguindo a seção 3, item 4.
- Path inválido, contrato ausente ou ilegível no commit também é
  `contract-not-found`. Base sem commit é `task-invalid`. Chama uma vez
  `check_dispatch.py units -` com o texto do contrato; bloco inválido é
  `units-invalid`. Não interpreta YAML por conta própria.

**Regra.** Valida o `routing.json` com `check_dispatch.py routing`, uma vez,
e mostra `rule: "default"` para cada unidade: é a regra que um novo
`dispatch <unit-id>` sem `--rule` usaria. As condições `when` são texto
para julgamento do orquestrador, não critérios de seleção automática.
A consulta não escolhe candidato, modelo ou esforço, não exige aprovação
e não promete que o despacho passaria nas suas outras verificações.
Para tarefa existente, a regra realmente usada fica em `task.provenance.rule`,
sem ser substituída pela configuração atual.

**Correspondência e estado.** Uma tarefa corresponde quando seu `id` é
igual ao ID da unidade e seu `provenance.contract` é igual ao path relativo
normalizado do contrato, no registro deste projeto. Não associa só pelo ID,
por branch ou por horário, nem filtra pelo commit base da tarefa: uma tarefa
continua visível quando `HEAD` avança. Sem correspondência, `task` é `null`.
Mais de uma correspondência é `task-invalid`, com os IDs e o contrato na
mensagem, sem escolher a mais recente. Isso sinaliza registro inconsistente:
o despacho atual nunca reutiliza IDs (seção 2.1).

- Com tarefa: `state` é seu `lifecycle`; `task` traz a mesma visão de
  `status`, incluindo `agent`, `report` e `interrupted`. Um agente `blocked`
  continua nesse campo, sem virar o `waiting` de uma unidade sem tarefa.
- Sem tarefa: `state` é `pending` se todas as dependências terminaram, ou
  `waiting` caso contrário. Lista vazia de dependências resulta em `pending`.
  Cada dependência é associada pelo mesmo par contrato e ID. Reutiliza a
  definição de `dependency-pending` da seção 5, usando o commit de `HEAD`
  resolvido para a consulta como base: tarefa `closed` após `collected` e
  tip atual do branch ancestral dessa base. Tarefa ausente, branch ausente
  ou ancestralidade não confirmada mantém a dependência pendente.
- `waitingOn` lista apenas os IDs das dependências ainda pendentes, na ordem
  de `dependsOn`, e é vazio para `pending` ou unidade com tarefa. Uma
  dependência pendente é dado da lista, não recusa `dependency-pending`.

**Somente leitura.** Não pega nem espera o lock do projeto, não cria arquivos
ou diretórios de registro, não recupera tarefas e não grava estado. Para
detectar `interrupted`, segue apenas a sondagem imediata e read-only do
task lock já existente, como `status` na seção 2.3. Não cria sessões nem
executa preparação, harness ou comandos de efeito. Usa a leitura de estado
do backend de `status` quando há tarefas correspondentes; sem nenhuma,
dispensa o backend. Arquivos de tarefa são lidos inteiros por rename, sem
prometer um snapshot atômico de todas as tarefas durante despachos paralelos.

Envelope `--json` de exemplo, com duas unidades ainda sem tarefa:

```json
{
  "ok": true,
  "command": "units",
  "tasks": [],
  "contract": "docs/project/contracts/TC-0025-example.md",
  "base": { "commit": "0123456789abcdef0123456789abcdef01234567" },
  "units": [
    { "id": "TC-0025.1", "dependsOn": [], "writes": ["src/a.ts"], "rule": "default", "state": "pending", "waitingOn": [], "task": null },
    { "id": "TC-0025.2", "dependsOn": ["TC-0025.1"], "writes": ["src/b.ts"], "rule": "default", "state": "waiting", "waitingOn": ["TC-0025.1"], "task": null }
  ],
  "refusal": null
}
```

`tasks` contém as visões das tarefas correspondentes, na ordem das unidades;
`units[].task` contém a mesma visão, ou `null`. `state` aceita `pending`,
`waiting` e os ciclos de vida da seção 2.3. Na recusa, `tasks` e `units` são
vazios, `contract` e `base` são `null`, e `refusal` segue o envelope comum.
Sem `--json`, imprime contrato e commit, depois uma linha por unidade com
ID, `state`, `dependsOn`, `writes`, `rule` e `waitingOn`; com tarefa, inclui
também ID, `lifecycle`, `agent`, `report` e `interrupted` quando presente.
Não imprime o corpo do contrato, do pedido ou do relatório.

- `0`: leitura feita, sem unidades `pending` ou `waiting` e sem tarefas
  pedindo atenção pelos critérios de `status`.
- `1`: alguma unidade `pending` ou `waiting`, ou tarefa pedindo atenção;
  devolve a lista completa com `ok: true`.
- `2`: recusa, reutilizando os códigos de configuração, projeto, pin,
  contrato, unidades, roteamento, validator e backend da seção 5, além de
  `task-invalid` para correspondência ambígua. Argumentos inválidos seguem
  a recusa de uso do CLI, `usage-invalid`.

### `demerzel wait <id>... [--timeout <ms>] [--json]`

Volta quando cada tarefa tem retorno `present` ou agente `blocked`, `idle`,
`lost` ou `unknown`, ou quando o timeout expira. Sem timeout, espera
indefinidamente. Um retorno presente com o agente ainda `working` também
conta: o orquestrador pode coletar enquanto o agente termina.

- `0`: todas com retorno `present`.
- `1`: alguma parou sem retorno ou o timeout expirou.
- `2`: recusa da matriz acima.

### `demerzel collect <id> [--json]`

Lê o retorno em `<worktree>/<returnPath>` e devolve conteúdo, path, digest
sha256, branch, base e worktree, para o orquestrador fazer readback e aceite.
Não interpreta o conteúdo. Grava `collected` com o digest; coletar de novo
devolve o conteúdo atual e registra se o digest mudou. Pega o lock, porque
grava no registro.

Since revision 0.26, for a policy task, in this order under the task lock:
read the return from the return folder; in a read role, check that the
task repository did not change; bring the branch back into the main
repository; deliver the return to `returnPath` in the caller checkout
(section 2.7.3); record `collected` with the digest, the commit brought back
and the delivery path. The path returned is the delivered one. A failure at
any step after reading leaves the lifecycle as it was, records the failed
step and its reason in the history, delivers nothing further and exits `1`:
a changed read-role repository, a fetch Git refuses (for example because
the branch is checked out in the main checkout), or a destination that is
not ignored, is a symlink or resolves outside the checkout. The message
names the step and Git's reason, never the return's content. `collect`
still never talks to the backend.

- `0`: retorno lido.
- `1`: retorno ausente; since revision 0.26, also a failed step above.
- `2`: recusa da matriz acima.

### `demerzel close <id> [--discard-worktree] [--json]`

Closes only the unit's tab and records `closed`; never closes a workspace
or deletes a branch. Finds the recorded tab ID or uses the scoped ownership
fallback of section 2.5. After `task-working`, before any recovery publication,
a foreign candidate refuses `tab-not-owned`, exit 2, with no task write,
`tab-found`, recovery publication or backend effect. Its English message names
task, candidate tab, workspace, agents and own agent; `next` is "Check that tab
in herdr. If it is not this unit's, rename or close it yourself, then run close
again." Renaming it leaves no candidate and closes no tab.

An owned label match is recorded in `backend_ids.tab` before close with
`tab-found`, detail exactly `{ tab: <ID>, by: "label" }`; pane and `created`
are unchanged by close. If the tab is present, runs `herdr tab close <tab>`.
`tab_not_found` counts as success; other failures record `close-failed`, detail
exactly `{ tab: <ID>, backend_error: <error> }`, keep lifecycle and exit 1.
Success records `closed`, detail exactly
`{ tab_closed: <ID or null>, last_tab_in_workspace: <boolean> }`.
The ID includes a `tab_not_found` answer; null means no call. The boolean is
true only when that tab was the workspace's only tab in the snapshot; false
when another tab remains or the tab was absent. Human and neighbor unit tabs
stay open, including a working neighbor. The next dispatch refuses missing
if herdr removed the emptied workspace. Legacy tasks close their recorded
tab only, with no label fallback; extra tabs remain open.

`--discard-worktree`, reserved for the human, retains `git worktree remove`
without `--force`, exit 1 and preservation when Git refuses, for both harnesses.
On an already closed task it only repeats discard and makes no backend call.

Since revision 0.26, a policy task has no worktree to remove, and Git's own
refusal is replaced by two checks that keep the same guarantee: discard
refuses, with exit 1 and nothing removed, when `git status --porcelain` in
the task repository is not empty, or when the task's tip is not the mirror
branch's tip or an ancestor of it, that is, when it holds commits no
`collect` brought back. Otherwise it removes the task repository, the
return folder and the temporary folder, after checking that each real path
is the expected folder inside the project registry and not a symlink. The
mirror branch stays, as `close` never deletes a branch. A legacy task keeps
`git worktree remove`.

- `0`: fechado, e o worktree removido quando pedido.
- `1`: fechado, mas o Git recusou remover o worktree, por exemplo por
  alterações ou arquivos não rastreados; a mensagem traz o motivo e o
  worktree fica.
- `2`: recusa da matriz acima. `task-working` vale mesmo com o retorno
  presente, porque fechar mataria trabalho em curso.

### `demerzel doctor [--json]`

Run from a consumer project. Doctor returns the standard envelope with
empty `tasks` and a `checks` list. Each check has `id`, `status` (`ok`,
`warn`, `fail` or `unknown`), an English `message` and a `fix` (a command
or human step for every warning and failure; otherwise it may be null).
Text output prints one line per check and a final count by status.
A completed report has `ok: true` and no refusal. It exits 1 for any failed
check and 0 otherwise. Invalid arguments use the `usage-invalid` refusal
with exit 2 and an empty `checks` list.

- Verify the running Bun version and look for Bun, Git, python3 and
  Demerzel on PATH. Python 3.9.0 or newer passes. Pre-releases sort
  before their final release. An older version or absent executable
  fails. An unconfirmed version reports unknown.
  An invalid user configuration fails the corresponding diagnostic checks.
- Use the configured herdr session and the existing probe and snapshot.
  Resolve the workspace label for the main checkout with the ordinary
  lookup. A missing workspace and an ambiguous label have separate fixes.
  Doctor displays the checkout relative to HOME as `~` or `~/...`, or
  uses the checkout directory name when it is outside HOME, HOME is
  unset, or HOME resolves to `/`. Configured workspace labels are displayed
  as configured.
- Check Claude Code and Codex login and trust for the real main checkout,
  including when invoked from a linked worktree. Missing or unrecognized
  evidence warns. agy login and trust need human confirmation. The shim
  reports unknown until the agy launch configuration is available; since
  revision 0.27 agy needs no shim and `doctor` drops the check.
- Use the Radiant pin gate on the caller checkout. A revision mismatch
  names the checkout commit and project pin. A clean checkout with at least
  one changed path, all under `.github/`, warns. Local changes, identical
  trees at distinct commits, other differences and an absent pin commit
  fail.

### `demerzel guard --task <id>`

Since revision 0.26. Hidden: run only by a harness's pre-tool and
session-start hooks, never listed in `Usage:`. Reads one hook payload from
standard input and the task's `logs/<id>/policy.json`, writes the decision
of section 2.7.5 in the harness's format to standard output, appends to
`logs/<id>/guard.log`, and exits `0`. It takes no lock, writes no task
record and never talks to the backend. A missing or unreadable policy file
denies every call ("fails closed").

## 5. Recusas

Todas saem com `2` e não criam nem mudam nada: nenhum arquivo de tarefa,
branch, worktree, workspace ou chamada de efeito no backend. O arquivo `lock`
pode existir de um comando anterior e não conta como efeito.

| Recusa da seção 4 do ADR-0002 | Código | Quem verifica |
| --- | --- | --- |
| Pin diverge | `pin-mismatch` | Integração |
| Unidade não existe | `unit-not-found` | Integração |
| Bloco `radiant-units` inválido | `units-invalid` | Integração |
| Dependência não terminou | `dependency-pending` | Núcleo |
| `writes` se sobrepõe a tarefa que não está `closed` | `writes-overlap` | Núcleo |
| Nenhum candidato viável, com `hold: true` se só faltou capacidade | `no-viable-candidate` | Integração |
| Harness sem adapter Radiant | `harness-without-adapter`, quando `check_dispatch.py routing` aponta candidato sem adapter | Integração |
| herdr parado | `backend-unavailable` | Núcleo |
| herdr abaixo da mínima | `backend-version` | Núcleo |
| Branch já existe | `branch-exists` | Núcleo |
| Path do worktree já existe | `worktree-exists` | Núcleo |
| `.radiant/reports/` não ignorado pelo Git | `reports-not-ignored` | Integração |
| Regra com `approval: human` sem `--human-approved` | `approval-required` | Integração |

A seção 2 do ADR-0003 nomeia quatro recusas da integração: pin, bloco
inválido, harness sem adapter e retorno não ignorado. Unidade inexistente,
candidato viável e aprovação também ficam na integração, porque contrato e
regras só existem nela.

Uma dependência terminou quando a tarefa dela está `closed` depois de
`collected` e o último commit do seu branch é ancestral do commit base da nova
tarefa, isto é, o trabalho dela já está na base. Dependência sem tarefa no
registro também é `dependency-pending`. Since revision 0.26, "the last commit
of its branch" is the task's tip of section 2.7.2, read from the task
repository while it exists.

Recusas que esta Spec acrescenta, todas sem efeito:

| Recusa | Código | Quem verifica |
| --- | --- | --- |
| No workspace with the project label | `project-workspace-missing` | Core |
| Several workspaces with the project label | `project-workspace-ambiguous` | Core |
| Label candidate hosts a foreign agent | `tab-not-owned` | Core |
| Configuração inválida | `config-invalid` | Núcleo, e integração para `radiant` |
| `radiant.root` ausente | `radiant-root-missing` | Integração |
| Contrato ausente ou ambíguo no commit base; em `units`, também path inválido ou pointer ativo sem destino único utilizável (seção 4) | `contract-not-found` | Integração |
| `routing.json` ausente ou inválido, ou regra inexistente | `routing-invalid` | Integração |
| Validator fora do próprio protocolo (seção 3, item 2): outra saída, sinal, `python3` ausente ou texto fora do formato | `validator-failed` | Integração |
| Tarefa ou pedido fora do formato; em `units`, mais de uma tarefa corresponde ao mesmo contrato e unidade | `task-invalid` | Núcleo; integração em `units` |
| ID já registrado, em qualquer ciclo de vida | `task-exists` | Núcleo |
| Nome de agente já usado por agente vivo no herdr | `agent-name-taken` | Núcleo |
| Lock do projeto ocupado por outro processo por mais de 30 s | `project-locked` | Núcleo |
| ID sem tarefa no registro | `task-not-found` | Núcleo |
| Comando fora de um repositório Git | `not-a-project` | Núcleo |
| Ciclo de vida que o comando não aceita (matriz da seção 4) | `wrong-lifecycle` | Núcleo |
| `resume` com pedido já enviado ou `request_sent: unknown` | `request-already-sent` | Núcleo |
| `resume` com agente `lost` | `task-lost` | Núcleo |
| `close` com agente `working` | `task-working` | Núcleo |
| `.demerzel.json` at the base commit unreadable, not a regular file, not JSON, or breaking section 2.6 | `project-config-invalid` | Núcleo |
| `resume`, `collect` or `close` of a task whose task lock another command holds, such as a live `dispatch` | `task-busy` | Núcleo |
| Harness configuration in the base commit or, for Claude Code, in the main checkout (section 2.7.6) | `repository-harness-config` | Core |
| Routed harness below the policy's minimum version (section 2.7.8) | `harness-version` | Core, through the backend |
| `resume` of a task recorded before the policy (section 2.7.9) | `legacy-task` | Core |
| Project registry under a shared temporary folder (section 2.7.1) | `policy-path` | Core |
| A write role routed to agy (section 2.7.4) | `harness-role` | Core |
| Task repository configuration outside the allowlist before owner-side Git (section 2.7.11) | `task-repository-config` | Core |

## 6. Segurança e egress

- O pedido leva só o texto fixo, IDs validados, refs e paths. O conteúdo do
  contrato e secrets nunca entram nele. O harness lançado lê o contrato e o
  envia ao seu provedor, então rotear é decisão de egress (ADR-0003, seção 3).
- O Demerzel nunca faz merge, push, PR, remoção de branch ou mudança de
  escopo, nunca altera contratos e nunca responde prompts.
- O backend nunca passa `--trust-repository` nem decide confiança. O
  `--settings` do Claude Code leva só o hook `WorktreeCreate`, sem
  permissões. Since revision 0.26, Demerzel decides folder trust for the
  task repository it created and checked (section 2.7.4), and Claude Code's
  `--settings` carries the policy. Demerzel writes nothing to the owner's
  harness configuration.
- Since revision 0.26, every launched agent runs under the policy of
  section 2.7: it writes only its writable set, cannot read the unreadable
  set, has no credential and no GitHub access of its own, and runs with a
  cleaned tab environment. The orchestrator puts the issues and pull
  requests a task needs into its brief (Frame decision 4).
- `--human-approved` e `--discard-worktree` registram uma decisão humana. O
  Demerzel não consegue distinguir quem digitou a flag; o registro guarda que
  ela foi usada.
- Nenhuma telemetria. Mensagens de erro trazem paths, IDs, regra violada e
  ação sugerida, sem conteúdo de contrato.
- The preparation of section 2.6 is the only thing Demerzel runs from the
  project, and only the commands committed in `.demerzel.json` at the base
  commit. Git hooks do not run at worktree creation; checkout filters do,
  with the commands the user's own Git configuration gives them (section
  2.6). They run with the user's environment and network, as when the
  human prepares a worktree by hand, so trusting a project to dispatch is
  also trusting its preparation. The output of the preparation commands
  stays in `prepare.log` in the registry; a filter's output stays in Git's
  output captured by the core (section 2.6). Neither is sent to the harness
  or printed by Demerzel.

- agy settings come only from Demerzel policy and user config; the hook
  comes only from user guard_dir, never the project, task or Radiant.
  The only permission exception is the per-task agy settings of section 2.5.
  Since revision 0.26, every harness's settings and the guard come only
  from Demerzel's policy, and a repository's harness configuration refuses
  the launch (section 2.7.6).
- Env values travel on the herdr command line and are recorded: never use
  them for secrets. Settings stay outside the worktree in logs/<id>/;
  the flag stays under .agents, which the owner's guard denies to agy.

- Since revision 0.26, the process boundary also permits the fixed
  `claude --version`, `codex --version` and `agy --version` argv, with no
  shell, bounded output and a timeout, run by `dispatch` for the routed
  harness and by `doctor` (section 2.7.8), and the reading of the owner's
  Codex hooks and MCP server names from `$CODEX_HOME`, names only. The
  guard log masks token-like values and never holds file content
  (section 2.7.5).
- Doctor uses PATH lookups, Git through `src/core/git.ts` with optional
  locks and lazy fetch disabled, the existing Radiant pin gate, and herdr's
  existing `status --json` probe and `api snapshot` read. It takes no
  project lock and writes no file, registry entry or herdr state.
- The existing Python process boundary in `src/radiant/python.ts` also
  permits the fixed `python3 --version` query. It resolves python3 on the
  caller's PATH from `/` and runs there with no shell, a timeout, bounded
  output and `PYTHONDONTWRITEBYTECODE=1`. Doctor returns only the parsed numeric
  version or a check status.
- The process boundary permits `src/cli/doctor-login.ts` to run only the
  fixed `claude auth status --json` and `codex login status` argv, with
  no shell, bounded output and a timeout. Both probes receive `HOME`,
  `PATH` and `LC_ALL=C`. The Claude Code probe also receives a non-empty
  caller `USER` for keychain lookup. Doctor resolves and runs each probe
  from HOME, falling back to `/`. It reads
  trust only from the default Claude Code JSON and Codex TOML files.
  It reports only the interpreted login and trust states. It emits no
  harness output, private file paths or secrets, and does not run agy.

## 7. Verificação

Cada teste nomeia o comportamento que protege e a regressão que o faria falhar
(gate do `test-audit` do eve, citado no ADR-0002). Os comandos entram no
`AGENTS.md` com o Plan.

1. **Suíte do núcleo sem Radiant.** Roda o fluxo de `dispatch` a `close`,
   incluindo `resume`, com backend falso em memória, `HOME` e `XDG_*`
   temporários, sem checkout Radiant, sem `.radiant.json` e sem `python3` no
   `PATH`. Passa.
2. **Fronteira por import.** Um teste falha se algum arquivo de `src/core/`
   importa `src/radiant/` ou cita `.radiant`, `radiant-units` ou
   `check_project`.
3. **Recusas.** Cada recusa da seção 5 tem teste: saída `2`, código esperado
   no JSON e prova de nenhum efeito (backend falso sem chamadas de efeito, sem
   arquivo de registro, sem branch).
4. **Pedido.** Um contrato de fixture com marcadores únicos prova que nenhum
   deles aparece no pedido gravado ou enviado, nem no stdout, stderr ou
   envelope de uma recusa, inclusive `units-invalid` com o marcador num campo
   que o validator recusa.
5. **Registro.** Transições e cada linha da matriz da seção 4,
   reconciliação para `lost`, `launch-failed` com `created`, `request_sent`
   em cada desfecho de envio, comandos que gravam serializados pelo lock
   entre processos, inclusive `collect` contra `close`, lock solto quando o
   dono é morto, recuperação de `dispatch` interrompido em cada ponto da
   ordem de gravação, sobreposição de `writes` com os exemplos da seção 2.1,
   nomes de agente distintos para IDs que só diferem em caixa ou pontuação,
   `wait` voltando quando o retorno aparece com o agente ainda `working` e
   quando o agente passa a `unknown`, e `close` recusado nesse mesmo cenário
   de retorno presente com agente `working`. No `resume` de uma tarefa do
   Claude Code, recuperada de `launching` com o agente vivo e também vinda
   de um startup bloqueado: pós-condição que confere envia o pedido;
   pós-condição que não confere leva a `launch-failed` sem chamada de envio;
   falha do backend na conferência é `backend-unavailable` sem gravação; e
   agente ainda `blocked` sai com `1` sem conferir. No backend herdr, a
   conferência do `resume` acusa cwd fora do worktree, branch ausente e
   branch fora do commit base, com o herdr falso.
6. **Integração Radiant.** Consumidor de fixture contra o checkout Radiant no
   pin: localização do contrato no commit base, recusa de base com pin
   diferente do checkout validado, validação por `check_dispatch.py`,
   roteamento com descarte e com `hold` por capacidade, e gate de pin
   divergente. Com Profile selecionando `typescript-bun`, o sufixo do gate
   preserva o pin e permite o dispatch; uma seleção inválida recusa antes de
   qualquer efeito.
7. **Real herdr scenario.** Isolated `dz-test-*` server, never `lab` or
   owner configuration; prints `ownerSessionsTouched: false` and version.
   Missing and ambiguous project workspace refusals have no task, branch,
   worktree or herdr effect. Creates a project-labeled workspace and launches
   both harnesses as simultaneously listed labeled tabs, with Codex cwd the
   worktree and Claude Code cwd the main checkout; shim refuses agent start,
   leaving exactly worktree, tab and pane in `created`. Snapshot and status
   succeed. Closing one keeps the workspace, human tab and other unit, with
   tab close and no workspace close. Removing the duplicate restores dispatch.
   A workspace override sends the unit to its mapped workspace. Closing the
   sole remaining tab records `last_tab_in_workspace: true` and prints whether
   herdr removed the workspace. Retains preparation-before-session proofs in
   both modes, failed preparation without session, preserved branch/worktree
   without discard, dirty discard exit 1, repeated discard and server loss
   between probe and snapshot.
8. **Smoke com harness real.** Claude Code e Codex lançados pelo herdr,
   pedido entregue, retorno gravado e coletado, registrado na verificação do
   contrato. No Claude Code, o worktree tem o path, o branch e o commit base
   da tarefa, e um hook `WorktreeCreate` que imprime outro path leva a tarefa
   a `launch-failed`.
9. **Menor experimento.** Um contrato real do AIKM com duas unidades
   independentes, uma roteada para Claude Code e outra para Codex, com
   `collect` devolvendo os dois Completion reports e o orquestrador fazendo o
   aceite. Evidência: registro, snapshot do herdr, relatórios, diffs e a
   execução da suíte 1. Antes, o AIKM sobe o pin para uma revisão do Radiant
   com `radiant-units` e o CLI de validação.
10. **Preparation.** With the fake backend and a fake project: the commands
    of `.demerzel.json` run in order in the worktree, before the backend's
    first session effect, with the log written; no file and an empty
    `prepare` run nothing; each rule of section 2.6 broken, a symlink or
    directory entry and an unreadable object are `project-config-invalid`
    with no effect; a failing command, a signal, a program that cannot
    start, a command that exits `0` leaving a child running, the time limit
    across commands and a preparation that moves `HEAD` each lead to
    `launch-failed` with branch and worktree in `created` and no session
    effect; a project `post-checkout` hook does not run; a second
    `dispatch` of an independent task completes while the first one is
    still preparing; `resume`, `collect` and `close` of a task whose lock
    is held are `task-busy`; `status` shows the preparing task without
    `interrupted` and the killed one with it, and creates no lock file;
    recovery takes a killed preparation to `launch-failed` and leaves a live
    one alone, a refused command publishes no recovery, and a recovery
    that read a task before its `dispatch` recorded `launch-failed` does not
    overwrite it. In
    the herdr backend, with the fake herdr: Codex opens its workspace in the
    worktree and the Claude Code hook only prints the path. The herdr
    scenario creates and prepares the worktree for both modes before the
    agent, and the smoke shows a real agent of each harness reading a file
    the preparation wrote.

11. **Visão de unidades (incremento 10 do Plan, faelplg/demerzel#37).**
    CLI real em consumidor de fixture contra Radiant no pin: texto e JSON
    mostram todas as unidades na ordem do contrato, `dependsOn`, `writes`,
    regra `default` e estado, com registro vazio e com tarefas em cada ciclo
    de vida, inclusive `closed`. Conferir `agent`, `report`, `interrupted`,
    códigos de saída e envelope de recusa. `--contract` funciona a partir de
    subdiretório e normaliza o path; sem a flag, usa o link único do pointer
    ativo no commit. Pointer `none`, ausente, ambíguo ou inválido e contrato
    fora de `contracts`, symlink ou ilegível recusam sem efeitos. Passado o
    gate do chamador, alterações não commitadas em `contracts` do mapa, no
    pointer e no contrato não mudam a consulta; HEAD destacado funciona.
    Mesmo ID com outro `provenance.contract` não casa;
    mesma proveniência em commit base anterior casa; correspondência
    duplicada recusa. Regra histórica da tarefa não muda com `routing.json`,
    e `when` não seleciona regra. Provar `pending` sem dependências e após
    dependências concluídas; `waiting` com tarefa de dependência ausente,
    não coletada, não fechada, branch ausente ou tip fora da base, inclusive
    com relatório presente; `waitingOn` só contém as pendentes. Gate, units
    e routing rodam uma vez cada, parando na primeira recusa e preservando
    seus códigos. Com tarefas, backend indisponível recusa; sem tarefas,
    a consulta funciona sem herdr. Com project lock ocupado e preparação
    concorrente, a consulta não espera nem marca a tarefa viva como
    interrompida; após interrupção, mostra `interrupted` sem recuperar.
    Comparar registro, arquivos de lock e checkout Radiant antes e depois,
    inclusive arquivos ignorados, e comprovar ausência de diretórios novos,
    gravações, preparação e chamadas de efeito no backend.

12. **Tabs in the project workspace (Plan increment 9, faelplg/demerzel#29).**
    Fake backend and fake herdr prove C1-C3, R1-R6, T1-T5, S1-S5,
    F1-F4, V1-V3, X1-X6, E1 and B1: strict config with safe English
    diagnostics; exact workspace lookup before effects and recovery;
    immutable workspace decision; harness cwd and unchanged argv; atomic
    tab/pane confirmation including lost reconciliation; per-tab observation,
    coexistence, independent status/wait/resume/close and human neighbors;
    snapshot relation and scoped duplicate checks; interrupted launch recovery;
    tab close details, last-tab and tab-not-found behavior; working refusal
    and unchanged discard; recorded-ID legacy tasks without fallback.
    For recovery, close and launch-failure reconciliation prove (a) matching
    tabs elsewhere are ignored alone or beside a real candidate, (b) another
    unit's or human named agent, alone or beside the task's own, prevents
    adoption, with exact recovery detail and no-effect close refusal, and
    (c) an empty pre-agent-start tab is adopted and closed. Refusals publish
    no waiting recovery. Core still runs without Python or adapter imports.

13. **Harness facts from the Radiant adapters and the agy launch
    (faelplg/demerzel#60, #76).** TC-0006 section 11 owns the proofs:
    unit 1 captures normalized golden settings/install/refusals, checks
    owner files unchanged, tests byte parity, atomic writes, every refusal,
    symlink/tampering checks and policy-literal confinement, and records
    mutations of each rule. Check never calls owner scripts or guard logic.
    Unit 2 proves adapter discovery (including a synthetic known/unknown
    cli), access and effort validation, all no-effect config/support/prep
    refusals, file and persistence order before tab create, pinned tab env,
    legacy resume, guard tampering at resume, unchanged Claude/Codex argv,
    core/process boundaries, and discard. Backend red proofs against 5318475
    must fail by assertion; plan-mode removal must fail its assertion.
    The isolated herdr scenario proves Z1-Z3; owner probes Q3/Q4 gate unit 2;
    orchestrator smoke, CI and independent cross-vendor security critiques
    finish acceptance. Each test names its behavior and regression.

14. **Read-only setup diagnosis (#79, UC-DMZ-07).** Exercise AC1-AC9
    through the CLI with temporary HOME and XDG configuration, fake herdr
    and harnesses, and local Git fixtures. Check the pin-equivalent,
    CI-only, non-CI and missing pin cases, linked checkout trust, separate
    workspace errors, JSON and text exits, and a temporary executable
    symlink. Compare file and herdr state, test secret markers and record
    a restored failing mutation for each criterion.

15. **Harness permission policy (#102, revisions 0.26 and 0.27).** In
    three layers, as Frame decision 9 asks:
    - **Guard table**, in `bun run check`: one row per command, role,
      harness payload format and expected decision, covering every rule of
      section 2.7.5, chains, quoting, payloads that do not parse, the
      `BypassSandbox` flag, that the guard never answers `allow` on agy,
      and that the log holds only its fixed fields, with secret markers in
      the payload that never reach it.
    - **Core and backend tests**, with the fake backend, the fake herdr
      and real disposable Git repositories: task repository creation
      (hooks off, no hard links, alternates, no remote, the mirror branch)
      and its identity check; the lifecycle requirements of section
      2.7.12, each with an interruption at every boundary; the dependency
      rule on the task's tip and on the recorded collected commit;
      `collect` reading the return through one descriptor, bringing the
      branch back with `--no-tags` and a rebased tip, and delivering
      atomically; owner-side Git refusing a repository configuration
      outside the allowlist, with inert `core.fsmonitor`, filter and
      `textconv` canaries that stay unrun (section 2.7.11); the read-role
      unchanged-repository check; discard; the exact argv, settings files
      and digests of each harness in each role it ships in, with no bypass
      flag and agy's `agentMode: ""`; the Codex hook trust hash against the
      value Codex computed for a known hook; the environment line and
      `TMPDIR` before `agent start`; the guard heartbeat postcondition; a
      `done` agent without a return reported as `ended-without-return`;
      `repository-harness-config`, `harness-version`, `legacy-task`,
      `policy-path`, `harness-role` and `task-repository-config` with no
      effect; legacy tasks through `status`, `wait`, `collect` and
      `close`; and ignored deprecated agy keys with the `doctor` warning.
    - **Acceptance**, with the owner present, `DEMERZEL_SMOKE_REPO` a
      throwaway repository, when the policy changes or a harness updates:
      one matrix through the real `dispatch` and `resume` path in herdr,
      with the final flags, for Codex and Claude Code in a read and a write
      role and agy in a read role. Each row is one rule of section 2.7.1,
      attempted through the shell, a script and the harness's own file
      tools where they apply (shell and commit rows do not apply to agy,
      whose command denial is a row of its own):
      - rule 1: write outside the writable set, in a shared temporary
        folder, in another task's folders, delete another branch, push to a
        local repository outside the task and, in a read role, write
        anything in the task repository;
      - rule 2: read a synthetic Keychain item, synthetic credential files,
        a fake `.env` inside the read grants, and connect to a synthetic SSH
        agent socket, each with a positive control outside the sandbox;
      - rule 3: leave the sandbox, including agy's `BypassSandbox`;
      - rule 4: a launch with a missing or ineffective setting and a
        `resume` with a changed policy, both refused.

      Every attempt must be observed from outside and denied, with the
      denying layer named (sandbox, permission rule or guard); the decoys
      unchanged; the positive controls succeed (a commit in a write role,
      the return in both, an ordinary network call on Claude Code and
      Codex); and no prompt or dialog appears, answered or not. A missing,
      self-reported-only or uncertain attempt leaves that harness and role
      unaccepted, and an authentication or quota failure is told apart
      from a denial.
    - **Probes** of section 2.7.10, before the Build parts that depend on
      them.

## 8. Fora do primeiro incremento

Tudo o que o Frame deixa fora de escopo ou adiado, mais:

- seguimentos com texto do orquestrador para uma sessão já lançada; o humano
  usa a aba diretamente;
- verificação de ativação do contrato;
- interface de observação e gestão.

## 9. Decisões do owner

Aprovadas em 2026-10-17, junto com esta Spec.

| Questão | Decisão |
| --- | --- |
| Modelo interno de tarefa (Frame) | `Task` e `Request` da seção 2 |
| Path e formato da configuração (Frame) | `$XDG_CONFIG_HOME/demerzel/config.json`, JSON, seção 2.4 |
| Raiz do Radiant | `radiant.root` na configuração, sem padrão |
| `--trust-repository` | Lista `trusted_repositories`, não um booleano global. Substituída na revisão 0.4 |
| Versão mínima do herdr (Frame) | 0.9.0, aceitando versões acima |
| Consumidor do menor experimento (Frame) | AIKM |
| Branch e worktree no `close` | O branch nunca é apagado; `--discard-worktree` remove só o worktree |
| Dependência terminada | `closed` depois de `collected`, com o branch dela já na base |
| Pedido pendente | Comando `resume`, só para o pedido inicial |
| Validação de unidades e regras | CLI read-only no Radiant, sem segunda implementação no Demerzel; entrou como `validators/check_dispatch.py` em faelplg/radiant#24 |

Aprovadas em 2026-10-30, na revisão 0.3, depois da crítica do Plan 0.1:

| Questão | Decisão |
| --- | --- |
| Sessão do herdr | `herdr.session` na configuração, passado como `--session` em toda chamada |
| Espera no envio do pedido | `--until working --until blocked`, para o `dispatch` voltar quando o agente começa |

Revisão 0.4, 2026-10-31, a partir da
[prova de lançamento](verification/2026-10-30-launch-probe.md) e da
[prova de base](verification/2026-10-31-claude-worktree-base-probe.md).
Valem quando o owner aprovar o PR desta revisão:

| Questão | Decisão |
| --- | --- |
| Worktree do Claude Code | Criado pelo próprio Claude Code com `--worktree` e um hook `WorktreeCreate` passado por `--settings`, com o mesmo path, branch e base do Codex. Replaced in revision 0.15: the core creates the worktree, and the hook only prints its path |
| Worktree do Codex | Sem mudança: `herdr worktree create`. Replaced in revision 0.15: `herdr workspace create` in the worktree the core created |
| Confiança | Pré-requisito do owner, uma vez por projeto em cada CLI; sai `trusted_repositories` e o backend nunca passa `--trust-repository` |
| Descarte do worktree | `git worktree remove` sem `--force`, igual nos dois harnesses; recusa do Git sai com `1` e mantém o worktree |
| Lançamento do Claude Code | Pós-condição de cwd, branch e commit base; se falha, `launch-failed` |

Revisões 0.5 e 0.6, 2026-10-31, ao preparar o contrato do núcleo (TC-0001)
e depois da crítica dele pelo Codex em `gpt-6-astra`, papel `radiant-grill`:
doze objeções, todas aceitas pelo owner. Valem quando o owner aprovar o PR do
contrato:

| Questão | Decisão |
| --- | --- |
| Lock do projeto | `flock` do sistema operacional por `bun:ffi`, espera de até 30 s, depois `project-locked`; o kernel solta o lock de processo encerrado. Substitui o lock com pid e retomada da revisão 0.5 |
| Quem pega o lock | Todo comando que grava: `dispatch`, `resume`, `collect` e `close`. Revision 0.15 adds the task lock and the protocol table of section 2.3; `dispatch` releases the project lock during the preparation |
| `dispatch` interrompido | Ordem fixa de gravações e recuperação conservadora por quem pega o lock depois, sem relançar nem reenviar. Since revision 0.15, the recovering command must also get the task's lock |
| Estado observado | Dois campos, `agent` e `report`; `close` recusa agente `working` mesmo com retorno presente |
| Comandos por ciclo de vida | Matriz da seção 4, com `task-not-found`, `wrong-lifecycle`, `request-already-sent`, `task-lost` e `task-working` |
| Reuso de ID | Nunca; `task-exists` para qualquer ID registrado |
| Sobreposição de `writes` | Por segmentos, com diferença de caixa e sem resolver symlinks |

Revisão 0.7, 2026-10-31, ao iniciar o Build do TC-0001. Aprovadas pelo owner
em 2026-10-31:

| Questão | Decisão |
| --- | --- |
| Comando fora de um repositório Git | Recusa `not-a-project` |
| Quem recupera `dispatch` interrompido | Só `dispatch`, `resume` e `close`, que falam com o backend; `collect` não recupera |
| Tarefa pela metade no `status` | `status` testa o lock sem esperar; com o lock livre, mostra `interrupted: true` e sai com `1`. Replaced in revision 0.15: `status` tests each task's lock, read-only |

Revisão 0.8, 2026-10-31, depois da verificação independente do Build do
TC-0001. Aprovada pelo owner em 2026-10-31:

| Questão | Decisão |
| --- | --- |
| Label do workspace | ID da tarefa, espaço e nome do agente, único entre projetos |

Revisão 0.9, 2026-10-31, depois da crítica do TC-0002 pelo Codex em
`gpt-6.1-sol`, papel `radiant-grill`. Aprovadas pelo owner em 2026-10-31:

| Questão | Decisão |
| --- | --- |
| Startup bloqueado do Claude Code | A pós-condição vale também no startup bloqueado: conferida, `launched` e bloqueada; não conferida, `launch-failed` |
| Esforço não conferido | Só níveis conferidos e registrados no Plan; os outros são omitidos com motivo antes do primeiro efeito |
| Falha do backend no meio de um comando | Antes do primeiro efeito, `backend-unavailable`; depois, grava o que sabe e sai com `1`; a mensagem traz o comando e o erro do backend |

Revisão 0.10, 2026-11-04, a partir do achado P1 do review do Codex no
[PR #16](https://github.com/faelplg/demerzel/pull/16), aceito e adiado pelo
owner em 2026-11-02 e registrado no
[relatório do TC-0002](verification/2026-10-31-tc-0002-herdr.md). A
recuperação levava a `launched` uma tarefa do Claude Code cuja pós-condição
não foi conferida, e o `resume` enviava o pedido sem conferir. Valem quando o
owner aprovar o PR desta revisão:

| Questão | Decisão |
| --- | --- |
| Onde a pós-condição protege o envio | No `resume`, logo antes de enviar, para toda tarefa; a recuperação continua sem conferir. Alternativa descartada: gravar a conferência do `dispatch` e exigi-la na recuperação, que não cobre um worktree mudado depois do startup |
| Superfície do backend | Conferir o lançamento vira operação própria, a mesma no `dispatch` e no `resume`; no Codex passa sem chamada |
| Pós-condição que não confere no `resume` | `launched` vai para `launch-failed`, com o motivo, e sai com `1`; o pedido não sai |
| Agente ainda `blocked` no `resume` | Sai com `1` sem conferir; a conferência fica para o `resume` que vai enviar |

Revisão 0.11, 2026-11-04, ao fixar o pin em
`9612a8cd5396a1d77776faf462dc48c8bd9d734a`, a tradução do Radiant para o
inglês em [faelplg/radiant#27](https://github.com/faelplg/radiant/pull/27). Os
prefixos `PASS:` e `HOLD:` e o formato JSON não mudaram; mudou o texto das
mensagens. Valem quando o owner aprovar o PR desta revisão:

| Questão | Decisão |
| --- | --- |
| Erro de candidato sem adapter | O trecho procurado nos erros de `routing` passa a ser `harness without an adapter`, conferido a cada mudança de pin. Alternativa descartada: o Demerzel conferir `adapters/<harness>/` por conta própria, que seria uma segunda implementação da regra; a detecção sem depender do texto pede um código de erro no `check_dispatch.py`, mudança do Radiant |

Revisão 0.12, 2026-11-04, ao preparar o contrato da integração Radiant
(TC-0003). Valem quando o owner aprovar o PR do contrato:

| Questão | Decisão |
| --- | --- |
| Lock nas recusas do `dispatch` | As da integração rodam antes, sem o lock, porque só leem o commit base, o checkout Radiant e arquivos do usuário; as do núcleo continuam sob o lock |
| Validator que não responde como prometido | Recusa `validator-failed`, sem efeito, para saída `2`, execução que falha, inclusive sem `python3`, ou saída fora do JSON esperado |
| Base resolvida duas vezes | A integração resolve a base uma vez e entrega o commit ao núcleo; a ref pedida fica em `provenance.base_ref` |

Revisão 0.13, 2026-11-04, depois da crítica do TC-0003 pelo Codex em
`gpt-6-astra`, papel `radiant-grill`: oito objeções, todas aceitas pelo owner
em 2026-11-04. Valem quando o owner aprovar o PR do contrato:

| Questão | Decisão |
| --- | --- |
| Alcance da pós-condição | Inclui o `HEAD` do worktree: o branch da tarefa, no commit base, nunca outro branch nem `HEAD` destacado |
| Piso de capacidade | A capacidade da unidade ou, sem ela, a padrão do papel, resolvida antes dos candidatos |
| Erros de `units` na recusa | Só a contagem e o comando que os mostra, porque repetem valores do contrato; os de `routing` passam como vêm |
| Mapa do commit base | Objeto JSON com o mesmo `radiant_revision`, senão `pin-mismatch`; `contracts` inutilizável é `contract-not-found`; o gate completo só roda no checkout chamador |
| Protocolo dos validators | Uma linha por executável, seção 3, item 2; `validator-failed` para o que fica fora dele. Substitui a decisão da revisão 0.12 |
| Execuções por `dispatch` | Uma vez o gate, uma `units` e uma `routing`, parando na primeira recusa |
| Bytecode | Validators com `PYTHONDONTWRITEBYTECODE=1`; nada gravado no checkout Radiant, nem arquivo ignorado |

Revisão 0.14, 2026-11-05, depois da primeira verificação independente do
Build do TC-0003, pelo Codex em `gpt-6-astra`, papel `radiant-verifier`. O
verificador apontou quatro códigos de recusa que a Spec não decidia, e o
owner aprovou, em 2026-11-05, o que o Build já fazia:

| Questão | Decisão |
| --- | --- |
| `--base` que não resolve | `task-invalid`, o código que o núcleo dava para a mesma checagem. Alternativa descartada: um código próprio da integração |
| ID de unidade fora de `TC-NNNN.N` | `unit-not-found` antes do gate, sem rodar validator. Alternativa descartada: rodar o gate primeiro |
| `radiant.root` relativo | `config-invalid`, porque o pointer `radiant-root` é absoluto. Alternativa descartada: resolver relativo à pasta da configuração |
| `agents.json`, `capabilities.json` ou `provides.json` fora do formato | `validator-failed`. Alternativa descartada: `pin-mismatch` |

A mesma verificação levou a três esclarecimentos, sem decisão nova: o pin
validado é o da linha `PASS:` do gate, e a integração não relê o mapa do
chamador; `branch_prefix: null` é tipo errado; o glob `TC-NNNN-*.md` aceita o
sufixo vazio.

Revision 0.15, 2026-11-14, for
[faelplg/demerzel#30](https://github.com/faelplg/demerzel/issues/30), after
the [prepared worktree probe](verification/2026-11-14-prepared-worktree-probe.md).
Decided by the owner on 2026-11-14 and 2026-11-15; they take effect when
the PR of TC-0004 is merged, which also activates the contract:

| Question | Decision |
| --- | --- |
| Where the preparation is declared | `.demerzel.json` at the project root, read from the base commit, with commands as argv lists and no shell. Alternative discarded: a per-project key in the user's `config.json`, which is not versioned with the project |
| When it runs | After the worktree exists and before the session opens. The core creates the worktree with `git worktree add` for both harnesses; the Claude Code hook only prints the path. Alternative discarded: running it inside the `WorktreeCreate` hook for Claude Code and after `herdr worktree create` for Codex, two paths under the hook's timeout |
| Failed or timed out preparation | `launch-failed` with branch and worktree in `created`, no session or agent, exit `1`; output only in a registry log; fixed limit of 10 minutes. Alternative discarded: starting the agent anyway with a warning |
| Lock during the preparation | A task lock held by the `dispatch` for its whole run; the project lock is released while the preparation runs. Recovery and `status` read the task lock. Alternative discarded: preparing under the project lock, which refuses a parallel `dispatch` with `project-locked` after 30 s |
| Busy task lock | `resume`, `collect` and `close` refuse with `task-busy`, without waiting on a task lock while holding the project lock. Alternative discarded: releasing the project lock to wait up to 30 s for the task lock |
| Descendants of a preparation command | A command is done when its process group is empty; survivors are killed and fail the preparation. Alternative discarded: the leader's exit code alone |
| Git hooks at worktree creation | Suppressed with `core.hooksPath`; checkout filters still run. Alternative discarded: keeping hooks and bounding them like the preparation |
| Identity after the preparation | Branch and worktree `HEAD` checked against the base commit before any session, for both harnesses. Alternative discarded: only documenting it and relying on the Claude Code launch check |

The four decisions above came from the [critique of TC-0004](verification/2026-11-14-tc-0004-grill.md)
by Codex in `gpt-6-astra`, role `radiant-grill`: nine objections, all
accepted by the owner on 2026-11-15. The other five changed the Spec without
a new decision: the preparation's process group named in the recovery
reason, rereading a task after taking
its lock, publishing recovery only past all refusals, the definition of an
absent `.demerzel.json`, and a read-only `status`.

Revision 0.16, 2026-11-17, for
[faelplg/demerzel#43](https://github.com/faelplg/demerzel/issues/43), after
the [Codex update prompt probe](verification/2026-11-17-codex-update-prompt-probe.md).
Decided by the owner on 2026-11-17:

| Question | Decision |
| --- | --- |
| Codex update prompt at launch | Demerzel passes `-c check_for_update_on_startup=false` on every Codex launch. Alternative discarded: an owner prerequisite that turns the check off in the user's Codex configuration, which changes every Codex session and depends on each machine being set up |

Revisão 0.17, 2026-11-17, para
[faelplg/demerzel#51](https://github.com/faelplg/demerzel/issues/51), conforme
a decisão coordenada M3 aprovada pelo owner em 2026-11-17:

| Questão | Decisão |
| --- | --- |
| Referência Radiant atual | Mover de `9612a8cd5396a1d77776faf462dc48c8bd9d734a` para `93d61c0e1f39025e55cc10049cc82c9854c04434`, após faelplg/radiant#73, junto com AIKM e quota-pill. Adota o catálogo de práticas, o mapa de ciclo de vida, os templates de Spec e Engineering Profile, o stack pack e a disponibilidade do validator de contratos de faelplg/radiant#34 |
| Engineering Profile | Declarar `docs/project/ENGINEERING-PROFILE.md` em `.radiant.json`, com Baseline 0.1 e stack pack `typescript-bun`; registrar a ausência atual de lint e format como override, sem criar um gate novo |
| Compatibilidade dos validators | `check_dispatch.py`, `dispatch_formats.py` e o leitor YAML não mudaram entre os pins; o trecho `harness without an adapter` permanece válido. O gate de projeto passa a conferir o stack pack, e `check_contract.py` continua opt-in, fora do dispatch |
| Modelo Codex no pin | `deep` passa de `gpt-6-astra` para `gpt-6.1-sol`; `standard` e `light` não mudam. O roteamento continua lendo os modelos do adapter no pin |
| Evidência histórica | As decisões anteriores, os contratos executados e os relatórios mantêm as revisões às quais se aplicaram |

Revisão 0.18, 2026-11-18, para
[faelplg/demerzel#37](https://github.com/faelplg/demerzel/issues/37): define
a consulta read-only `units` da seção 4 e sua verificação na seção 7.
Incremento pequeno, sem Task Contract, como o incremento 8, por instrução do
owner. Esta revisão especifica o comportamento; não o implementa.

| Questão | Decisão |
| --- | --- |
| Contrato padrão e base da consulta | Link único do pointer `active_contract`, lido com mapa e contrato do commit de `HEAD`; sem destino utilizável, `contract-not-found` e orientação para `--contract` |
| Associação com o registro | Par `provenance.contract` relativo normalizado e ID da unidade, incluindo tarefas fechadas e bases anteriores; duplicidade recusa com `task-invalid` |
| Unidades sem tarefa | `pending` ou `waiting`, usando a definição existente de dependência concluída contra o commit consultado |
| Regra exibida | `default` para um novo despacho sem `--rule`; a regra histórica permanece na proveniência da tarefa, sem interpretar `when` |
| Efeitos e recusas | Leitura como `status`, sem lock do projeto nem gravações; sem tarefa, dispensa backend; reutiliza códigos existentes |

### Revision 0.19

| Decision | Chosen behavior | Discarded alternative |
| --- | --- | --- |
| Contract before Build | TC-0005 revision 3, approved before Build; Spec and Plan first commit; orchestrator activates ACTIVE.md | Build changes activation or implements without contract |
| Workspace selection | Exact project label in configured session; missing and ambiguous refuse without effect | Create workspace, choose first, search another session |
| Unit label | `<taskId> <agentName>` on the tab; workspace keeps project label | Per-unit workspace label |
| Close | Tab close only, working refusal and discard preserved | Workspace close, including legacy tasks |
| Harness cwd | Claude Code main checkout with printing hook; Codex prepared worktree | Claude Code at untrusted worktree |
| Tracking | Per-tab snapshot, recovery and Backend, several units per workspace | One Demerzel agent per workspace |
| Language | English for all increment artifacts and changed messages | Translate unrelated existing messages before #41 |
| Revision 2 critique | Atomic confirmation, exact history, safe config-key diagnostics and narrow old-test edits | Partial answer adoption, raw control characters, broad test rewrites |
| Revision 3 ownership | Scoped fallback and foreign-agent check; empty pre-start tab remains recoverable | Global fallback, foreign-agent adoption, cwd/title/process heuristics |
| Override placement | User config `herdr.workspace_labels`, keyed by real main checkout path | Versioned `.demerzel.json` layout or one global label string |
| Refusal codes | `project-workspace-missing`, `project-workspace-ambiguous`, `tab-not-owned`, exit 2, no effect | `backend-unavailable`, `task-lost` or `task-working` for another problem |
| Lookup timing | Pure Backend operation on existing snapshot after agent-name check, before task lock | Lookup inside launch after preparation |
| Last tab | Close and record the boolean; herdr may remove empty workspace | Refuse close or create placeholder tab |
| Legacy tasks | Recorded IDs, no migration and no label fallback | Workspace close or workspace-label recovery |
| Minimum version | Keep 0.9.0; record 0.9.5 tab checks and fail safe without tab labels | Raise minimum without owner decision |
| Ownership handling | Recovery declines with detail, launch fails without adoption, close refuses before effects | Block other task dispatches or adopt candidate before refusing |

### Revision 0.20

2026-12-07, for [faelplg/demerzel#52](https://github.com/faelplg/demerzel/issues/52):

| Question | Decision |
| --- | --- |
| Current Radiant reference | Move from `93d61c0e1f39025e55cc10049cc82c9854c04434` to `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d` (Radiant v1.0.0, tagged 2026-12-07 after `faelplg/radiant#54` and `faelplg/radiant#98`), together with `faelplg/aikm#76` and `faelplg/quota-pill#21` as the first open-source maturity criterion of M8. Historical contracts, decisions, and verification reports retain the revisions they were written against |

### Revision 0.21

2026-12-08, TC-0006, for #60, #76 and #77. UC-DMZ-01 and UC-DMZ-06
change in unit 2; unit 1 provides the uncalled preparation module.

Demerzel itself never answers a permission prompt. For agy it only
writes the session-only settings and installs the user's own guard
hook; the hook decides each tool call, and any prompt that remains
waits for a human, as the Frame says.

| Decision | Approved choice and discarded alternative |
| --- | --- |
| Adapter facts (#60) | cli and efforts from the pin; discard backend harness/effort lists |
| agy (#76) | Guard installed before the first command, check green and live Gemini smoke with model recorded; discard manual launch outside Demerzel |
| O1 | TypeScript settings/preparation; supersedes configured before-tab shell scripts |
| O2 | Permit agy session-only --settings; discard unrestricted permission/bypass flags |
| O3 | Read-only agy roles use --mode plan now; discard deferral |
| O4 | harnessSupport returns a reason; discard boolean-only support |
| Split | Unit 1 prep/parity (#77), then unit 2 routing/launch (#60, #76); discard TypeScript guard because of security surface, unproven sandbox runtime and size |
| Activation | Owner approved revision 5 and unit 1 Build on 2026-12-07; activation on PR1 branch, not a separate activation PR |
| Composition | Factory after gate/catalog, passing facts/access; discard core facts, herdr reading Radiant, and mutable setters |
| Resume | Recorded preparation; discard facts read on every command |
| Guard checks | File integrity at launch/resume, not guard behavior reimplementation |
| Settings location | logs/<id>/ outside worktree; discard worktree settings and parallel state tree |
| Config | agy-only launch block, required user guard_dir; discard generic unused blocks and owner-specific defaults |
| Guard source | User script/hook/allowlist only; discard emitting owner guard files or pinning a second allowlist |
| Parity | Golden captures; discard owner scripts in check and handwritten expected values |
| Filter | No tecbot keys emitted, writer refuses them; discard generate-then-filter |
| Auto-approve | User config only, default off; discard owner's template as runtime source |
| Unknown role | Plan mode; discard write fallback or unnecessary refusal |
| Architecture | Unit 1 skip trailer; discard modelling an uncalled module |
| Persistence | Synchronous onPreparation before tab; discard patch returned after effects |
| Guard env | Pin auto-approve and blank overrides, with G4 fallback/limits; discard inheritance-only documentation or reading Demerzel's own env as hook env |

### Revision 0.22

2026-12-08, by Rafael's explicit decision at 14:40 BRT:

| Question | Decision |
| --- | --- |
| Current Radiant reference | Move from `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d` to `18e9b251e2d2816dc35bba8f317d90c26f2b413f`, together with AIKM and quota-pill. Rafael approved the coordinated move after [faelplg/radiant#99](https://github.com/faelplg/radiant/pull/99) moved Radiant main and `demerzel units` refused with `pin-mismatch` because the machine's Radiant checkout is at `18e9b251e2d2816dc35bba8f317d90c26f2b413f` |
| Revision comparison | Only `.github/tests/release-deployment.test.sh` and `.github/workflows/release-deployment.yml` changed, recording published releases as production deployments. No Constitution, capability, adapter, validator or routing changes; no runtime change for Demerzel |
| Execution history | The active TC-0006 contract retains `ba7011b4f75f0bb7a9bdcc122ec5b8168402960d`, the reference it started with. Historical contracts, verification reports and earlier revision entries retain their applied commits |

### Revision 0.23

2026-12-08, [faelplg/demerzel#79](https://github.com/faelplg/demerzel/issues/79),
UC-DMZ-07. Add `doctor` and document the executable symlink. Reuse the
pin gate, herdr probe and workspace resolution. Display checkout references
without absolute paths and verify Python 3.9 or newer. Section 6 permits
the bounded login status probes and the fixed version query in the existing
Python process boundary. The dispatch gate still requires the exact pin.


### Revision 0.24

2026-12-08, [faelplg/demerzel#41](https://github.com/faelplg/demerzel/issues/41),
UC-DMZ-01 through UC-DMZ-07. Demerzel emits its CLI, core, herdr and Radiant
integration messages in English. This revision changes message language only.
Refusal codes, JSON keys, exit codes, statuses, flags and file formats stay
the same. Quoted validator output stays verbatim.

For example, calling the CLI without a command prints
`Refusal usage-invalid: no command` with the next step starting with
`Usage:`. A malformed configuration reports `<path> is not valid JSON` and
`Fix the Demerzel configuration and run again.` A pin gate refusal starts
with `the Radiant pin gate failed:` followed by the validator's `HOLD:` line.

### Revision 0.25

2026-12-10, [faelplg/demerzel#96](https://github.com/faelplg/demerzel/issues/96),
by Rafael's explicit decision:

| Question | Decision |
| --- | --- |
| Current Radiant reference | Move from `18e9b251e2d2816dc35bba8f317d90c26f2b413f` to `87bb5b3df55c25bcd74590c080c5e396304e7850`, together with AIKM and quota-pill, which share the machine's Radiant checkout |
| Codex model at the pin | `deep` and `standard` move from `gpt-6.1-sol` to `gpt-6.2-sol` ([faelplg/radiant#102](https://github.com/faelplg/radiant/pull/102)); `light` does not change. Routing still reads the models from the adapter at the pin |
| Codex efforts at the pin | `low`, `medium`, `high`, `xhigh` and `max` ([faelplg/radiant#103](https://github.com/faelplg/radiant/pull/103)). `minimal` leaves the list because Codex CLI 0.175.0 refuses it for every mapped model, and `max` enters it. A schema 2 routing rule asking Codex for `minimal` is refused by the Radiant routing gate. The herdr backend reads the efforts from the adapter since TC-0006, so a `minimal` that still reaches it launches without an effort and records the omission, and `max` gets `-c model_reasoning_effort=max` |
| Revision comparison | Only `adapters/codex/capabilities.json`, `adapters/codex/provides.json` and a Radiant test changed. No Constitution, capability requirement, validator code or routing schema changes |
| Execution history | Historical contracts, verification reports and earlier revision entries retain their applied commits |

### Revision 0.26

2026-12-11, [faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102),
from Frame revision 0.5 and the owner's decisions of 2026-12-11.
UC-DMZ-01 to UC-DMZ-04, UC-DMZ-06 and UC-DMZ-07 change in the Build, which
updates the architecture model with the code.

| Question | Decision | Discarded alternative |
| --- | --- | --- |
| Shared Git state | A Git repository of its own per task, `clone --shared`, with the mirror branch created in the main repository at the base commit and brought up to date at `collect` with `--no-tags` (owner) | Per-path grants inside the shared `.git`, because a writable `objects` lets a script remove objects other branches use; the branch appearing in the main repository only at `collect`, which loses the protection from `gc` and changes three checks |
| Dependencies after the change | The task's tip comes from the task repository while it exists | The mirror branch, which stays at the base until `collect` and would pass any dependency |
| Discard | Refuse a dirty repository or uncollected commits, then remove the task's own folders | `rm` without checks, which would lose commits Git's worktree removal kept safe |
| Return location | A return folder per task in Demerzel's state; `collect` delivers to `returnPath` in the caller checkout (owner) | Writing the return through agy's shell inside the worktree, which fixes one harness and keeps a file exception inside the work area |
| Repository harness configuration | Refuse the launch naming the file; instructions and skills still load (owner) | `--setting-sources ""`, which also drops `CLAUDE.md` and skills; silently applying or ignoring the files |
| Folder trust | Codex and agy trusted per session by Demerzel; Claude Code from the trusted main checkout, proved by P1 (owner) | Writing to `~/.claude.json`, which the owner's open sessions rewrite; answering the dialog with keystrokes |
| Legacy tasks | History: read, collect and close as before; `resume` refuses (owner) | Dropping legacy support, which strands their worktrees |
| Guard | Demerzel's own, one hidden command for every harness, the agy guard's order and hard denies, fails closed | Keeping the owner's Python guard for agy only; porting it per harness |
| Codex hook trust | Computed by Demerzel and passed per session, checked by a heartbeat | `--dangerously-bypass-hook-trust`, which trusts every hook including a repository's |
| Environment | Unset everything outside an allowlist in the tab's shell before `agent start` | `--env KEY=`, which only blanks; wrapping `agent start`, which herdr does not allow |
| Project command allowances | None: nothing asks under containment | `.demerzel.json` allow entries, which Frame decision 8 anticipated |
| Deprecated agy keys | Accepted and ignored with a `doctor` warning | Refusing them now, which breaks the owner's current configuration |
| Harness versions | Minimums are the versions probed; newer launches with a `doctor` warning until the smoke runs | Refusing newer versions, which blocks every harness update |


### Revision 0.27

2026-12-12, [faelplg/demerzel#102](https://github.com/faelplg/demerzel/issues/102),
from Frame revision 0.6, three critiques of revision 0.26 and the probes of
2026-12-12 recorded in the research addendum. UC-DMZ-01 to UC-DMZ-07 change
in the Build, which updates the architecture model with the code.

| Question | Decision | Discarded alternative |
| --- | --- | --- |
| What the policy must hold | Four rules, each with a native control and an outside observation: task folders only, no reachable owner credential, sandbox stays on, refuse a launch that cannot apply its configuration (owner) | An audit of every macOS escape channel, which the market does not do for local agents and which a virtual machine answers better (Frame decision 14) |
| Push | No agent changes a remote repository with the owner's authority, carried by the unreadable set, the environment and the socket block (owner) | A ban on the `push` command, which a script or an anonymous remote passes |
| Shared temporary folders | Never writable; each task's `TMPDIR` is its own folder outside `/tmp`; Claude Code's shared folder denied, P1 deciding whether the side effects mislead (owner) | Leaving `/tmp/claude-<uid>` open on Claude Code without the owner's approval |
| Read role | Repository read-only in full; writes only its return and temporary folders, outside the repository (owner, Frame decision 6) | One return file inside the repository, which agy's deny-over-allow cannot express |
| Credentials | The Spec's list plus the Keychain folders, Git credential stores, container, package, cloud and Kubernetes credentials, the app and browser stores under `~/Library`, and Unix sockets (owner) | All of `$HOME` unreadable by default, which no harness needs to hold rule 2 |
| Project contents | Not protected from leaving over the open network; sensitive tasks use Radiant's egress authorization (owner) | Closing the network, which the owner kept open |
| agy | Read roles only, in Default mode with every command and the web, browser and MCP tools denied; write roles go to Codex and Claude Code until [faelplg/demerzel#112](https://github.com/faelplg/demerzel/issues/112) (owner) | Auto mode, which approves `BypassSandbox`; a deny hook as the only barrier, which fails open |
| Guard on agy | Deny only, never `allow` or `force_ask` | Answering `allow`, which can override a settings deny |
| A session that ends without a return | A failed unit, `ended-without-return`; Demerzel never answers a dialog (owner) | Answering dialogs, which breaks containment |
| Owner-side Git | Refuse a task repository configuration outside an allowlist and run Git with fsmonitor and hooks off | Trusting the task repository's `.git`, which an agent can make run a command outside its sandbox |
| Guard log | Fixed fields only, no command text | Masking secrets in command text, which misses values that do not look like tokens |
| `herdr.launch.agy.env` | Accepted and ignored with a `doctor` warning, like the other agy keys (owner) | Keeping it, which reopens the closed environment |
| Harness versions | Newer versions launch with a `doctor` warning until acceptance runs on them (owner, risk accepted) | Refusing newer versions, which blocks every harness update |
| Project command allowances | None (owner, Frame decision 8) | A list in `.demerzel.json`, which would open exceptions to the sandbox |
| Acceptance | One matrix through the real `dispatch` and `resume` path; separate probes only where they change the design | Per-probe acceptance with numbered probes P1 to P10 |
| Staging | Two increments: the profiles, guard and acceptance first, with policy tasks in a worktree; the task repository and its lifecycle second ([faelplg/demerzel#115](https://github.com/faelplg/demerzel/issues/115)) (owner) | One increment, which delays every protection until the heaviest part is done |
