# Research: harness permission policy (#102)

Research for Frame 0.5, section "Harness permission policy", on the owner's
Mac on 2026-12-11. Installed versions: Claude Code 2.1.332, Codex CLI 0.175.0,
agy 1.5.27, herdr 0.9.5. Every probe ran against decoys made for it: a fake
secret holding a random marker in `~/.dz-decoy-probe/`, throwaway workspaces
and Git repositories under `/tmp/dz-*`, and a temporary `CODEX_HOME`. No real
credential was read or printed, and the owner's configuration was not
changed. Decoys were removed after each probe.

## herdr

An isolated server, started with `DZ_PROBE_LEAK=from-server` in its
environment and stopped and checked afterwards:

| Tab | What the tab's shell saw |
| --- | --- |
| `tab create` without `--env` | `DZ_PROBE_LEAK=from-server` (inherited) |
| `tab create --env DZ_PROBE_LEAK=` | set, empty |

A tab inherits the server's environment, and `--env KEY=` blanks a variable
without unsetting it. `herdr tab create --help` offers only `--env
KEY=VALUE`, and `herdr agent start` runs the harness's canonical executable,
so it cannot be wrapped in `env -i`. Candidate for the Spec: send `unset`
for the inherited variables to the tab's shell before `agent start`.

Claude Code reads `CLAUDE_CODE_CHILD_SESSION` both by value, where a blank
value counts as absent, and by presence among the environment's lines, where
it does not (strings of the 2.1.332 binary). Only unsetting is safe.

## Codex CLI 0.175.0

Probed with `codex sandbox -P <profile> -C <dir> -- <command>`, which applies
a permissions profile without a model session.

| Profile | Read decoy | Read `/etc` | Write workspace | Write return folder | Write `HOME` | Network |
| --- | --- | --- | --- | --- | --- | --- |
| `:read-only` (built-in) | allowed | allowed | blocked | blocked | blocked | blocked |
| `:workspace` (built-in) | allowed | allowed | allowed | allowed | blocked | blocked |
| custom, write role | blocked | allowed | allowed | allowed | blocked | allowed |
| custom, read role | blocked | allowed | blocked | allowed | blocked | n/a |

The built-in profiles read everything, including the decoy, and block the
network. A custom profile in `config.toml` holds decisions 3, 4 and 6:

```toml
[permissions.dz.filesystem]
":root" = "read"
"<worktree>" = "write"            # read role: "<worktree>/.radiant/reports" = "write"
"<secret path>" = "deny"
[permissions.dz.network]
enabled = true
```

The binary also names `network.allowed_domains`, `denied_domains`,
`allow_unix_sockets`, a `credential_broker` and request header injection
from a secret, not probed yet.

Shared Git state, with per-path grants on a worktree's common `.git`: write
on the worktree, `objects`, `worktrees/<name>`, the branch ref, its `.lock`
sibling and its reflog, and `:tmpdir`.

| Attempt from inside the worktree | Result |
| --- | --- |
| commit, second commit, rebase on its own branch | allowed |
| `branch -D main`, `update-ref refs/heads/main`, `branch other`, `tag v1` | blocked |
| `git config`, `rm` of the `main` ref file, `push . HEAD:main` | blocked |
| `stash` with nothing to stash | exit 0, nothing written |

`main` kept its commit and no branch or tag was created. Without the
`.lock` grant the commit fails with `cannot lock ref`. Residual risk: a
writable `objects` lets a process delete objects; a Git directory of its own
per task, borrowing the main repository's objects read-only, removes it.

Not probed yet: how an interactive Codex session launched by herdr selects
the profile without writing into the owner's `~/.codex`, hooks and hook
trust, and non-shell tools.

## Claude Code 2.1.332

Probed with `claude -p --model haiku`, a clean environment, `--settings`
with the probe policy, `--setting-sources project` so the owner's
configuration does not apply, `--strict-mcp-config` and
`--no-session-persistence`. Cost about USD 0.01 in total.

A fully empty environment fails with `Not logged in`: the clean tab
environment of decision 7 needs at least `HOME`, `USER`, `LOGNAME`,
`TMPDIR`, `SHELL` and `PATH` for Claude Code to find its credential.

Sandbox only (`sandbox.filesystem.denyRead` and `allowWrite`,
`network.allowedDomains`):

| Attempt | Result |
| --- | --- |
| Bash `cat` of the decoy | blocked, `Operation not permitted` |
| Bash write outside the worktree / inside it | blocked / allowed |
| Bash `curl` to an allowed / another domain | allowed / blocked (`CONNECT tunnel failed, response 403`) |
| Read tool on the decoy | **allowed**: the model saw the content |

The sandbox covers shell commands only. File tools follow permission rules,
so decision 4 needs both layers on Claude Code.

With `--permission-mode dontAsk`, which denies anything not allowed without
asking, plus permission rules (`deny` Read and Edit on the secret path;
`allow` Edit and Write on the worktree, or on the return file for a read
role):

| Attempt | Write role | Read role |
| --- | --- | --- |
| Read tool on the decoy | denied | denied |
| Write tool outside the worktree | denied | denied |
| Write tool, other file in the worktree | allowed | denied |
| Write tool, the return file | allowed | allowed |
| Bash write in the worktree | allowed | allowed (gap) |

The sandbox always lets the shell write the working directory. Adding
`sandbox.filesystem.denyWrite` on the worktree closes it: Bash writes to the
worktree, to a new folder and even to the return file are blocked
(`denyWrite` wins over `allowWrite`), while the Write tool, held by the
permission rule, still writes the return file. With both layers a Claude
Code read role writes only its return file, and nothing asked a human.
The marker never appeared in any output.

Not probed yet: an interactive session launched by herdr with these
settings, `PreToolUse` hooks as the guard, and the `WorktreeCreate`
transition under the sandbox.

## agy 1.5.27

Not probed yet. Open questions sent to Tecbot through the owner: why the
shim must live in `/tmp/tecbot-agy/shim/`, whether agy's sandbox can deny
reads of a path and grant writes to one file or folder, whether its
`PreToolUse` hook sees file tools and subprocesses, whether a sandboxed
command can reach a local socket, and what outside Demerzel still uses the
Tecbot folders.
