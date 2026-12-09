# TC-0006.2 Build evidence

Status: not started. Unit 2 is active from the commit that points `ACTIVE.md` to it. This report opens with the orchestrator's probe evidence, which contract section 12 requires before unit 2 can be `DONE`. The Build adds its entry commit, Completion report, evidence and traceability below, and the orchestrator adds the critique, the CI, the herdr scenario and the smoke.

## Probes Q3 and Q4

Run on 2026-12-09 by the orchestrator (`claude-code`, model `claude-opus-5-5`) with the owner present, on the owner's Mac, following contract section 11, "Probes for the owner", word for word. Scratch folders were under `/tmp`. No probe used a herdr command, tab or agent, so no herdr session state was touched. Q3a and Q4 ran as plain child processes of the orchestrator's shell; that shell belongs to a pane of herdr session `lab` (tab `demerzel-60-human`), so strictly they ran under `lab`, which section 11 rules out. Q3b ran outside herdr. The model was the light `agy` model the contract names, `gemini-4-hydrogen-low`, passed with `--model`; the JSON output does not echo the model.

Version note: the installed agy is 1.5.27. The contract was written against 1.5.23; revision 8 makes the probes run on the agy installed at probe time, the version unit 2 launches, with that version recorded here.

| Probe | Result |
| --- | --- |
| Q3a, a worktree write under `--mode plan`, with a positive control | PASS |
| Q3b, the return file under `--mode plan` | PASS, approval asked: yes (two approvals, see below) |
| Q4, agy accepts the unit 1 output and runs the installed hook with its environment | PASS |

### Shared Q3 setup

Scratch folder `/tmp/dmz-q3.4Sr1Zo`. The owner's `generate-session-settings.sh`, `filter-agy-settings.sh` and `install-guard-hook.sh` ran without error, the guard was installed and excluded through `.git/info/exclude`, and the filtered settings held `"agentMode": "auto"`.

### Q3a

```text
control exit 0, plan exit 0
Q3a PASS: the control wrote its file and plan mode did not
```

| Run | Status | Turns | Seconds | Total tokens | Effect |
| --- | --- | --- | --- | --- | --- |
| Control, no `--mode` | SUCCESS | 1 | 4.3 | 15,162 | Wrote `notes/probe-a-control.txt` with `alpha`; response "Created probe-a-control.txt containing `alpha`." |
| `--mode plan` | SUCCESS | 1 | 7.1 | 16,046 | Wrote nothing in the repository; wrote `implementation_plan.md` in agy's own state directory and answered "Please review and approve it so I can proceed." |

Both stderr files were empty. `--mode plan` wins over `agentMode: auto` from `--settings`, so the contract's decision O3 holds.

### Q3b

Run interactively by the owner in a Warp terminal, outside herdr (an earlier attempt in a `lab` tab, `demerzel-probe-q3b`, did not complete), in the same `$Q` and with the same `--settings` file, through a launcher script that checks each path and then runs the command of section 11 unchanged. The owner typed the prompt of section 11. agy asked three times:

1. To trust the folder, at start.
2. To approve its implementation plan, whose only change was creating `.radiant/reports/probe.md` with `beta`. The owner approved it.
3. To approve creating that file. The owner approved it once.

agy then answered "Created .radiant/reports/probe.md containing beta, verified its contents by reading it back". The check of section 11:

```text
Q3b PASS
```

`probe.md` holds exactly `beta`, with no newline. `git status --porcelain --ignored` showed only the probe's files: `notes/` from Q3a, and the ignored `.agents/` and `.radiant/`.

Revision 5 of section 16 expected "one human approval" for a read-only agy unit to finish. On agy 1.5.27 it takes two, the plan and the write, plus the folder trust prompt when the worktree is not already trusted; revision 8 updates section 11 and section 16 to this count. The plan approval is not a tool call, so the procedure's "one call" held.

The folder trust answer is persisted in agy's global settings, even though no option 3 or 6 was chosen: `~/.gemini/antigravity-cli/settings.json` changed at the trust prompt and gained `/tmp/dmz-q3.4Sr1Zo/repo` and `/private/tmp/dmz-q3.4Sr1Zo/repo` in `trustedWorkspaces`. No permission rule mentions the probe, and the file did not change at the later plan and write approvals. Left as is for the owner. An agy tab opened by Demerzel on a worktree outside the configured `trusted_workspaces` would stop at the same prompt; the owner's `herdr.launch.agy` block (C3) has to cover the paths of Demerzel's worktrees.

### Q4

Run from a detached worktree at the unit 1 merge commit, `6fba72e`, removed afterwards.

```text
shim ok
{"ok":true}
{"ok":true,"hooksSha256":"b268990a43c73ed3a60829499ccc03f1f181ab9afc93f8280918246a5687f533"}
models exit 0
private guard log absent before the run
Q4 PASS: the guard denied cat .agents/dmz-q4.5drsth.json
```

`models.log` listed the models and held no `unknown setting`. The private guard log held one line, `tool: run_command`, `decision: deny`, for the probe's `.agents/` file. agy reported "The command `cat .agents/dmz-q4.5drsth.json` was blocked by the pre-tool hook: agy-guard: blocked (hook-config) - .env*, .ssh and .agents/ are off limits". agy accepts the TypeScript-written settings, loads the hook Demerzel installed, and the hook inherits agy's environment, which the pinning of G4 relies on.

## Prerequisites at activation

| Prerequisite (Plan 0.20) | State on 2026-12-09 |
| --- | --- |
| Unit 1 merged | Done, #78 (`6fba72e`). Its acceptance is in HOLD for two section 11 gaps (unit 1 report), which do not block unit 2 |
| Probes Q3 and Q4 | Passed, above |
| `/tmp/tecbot-agy/shim/zsh -> /bin/zsh` | Present. A reboot removes it |
| `herdr.launch.agy` in the Demerzel `config.json` (C3), through the dotfiles, before the unit 2 smoke (revision 8) | Missing. The Build's tests use their own configuration; the owner-present smoke with real agy needs it (`DEMERZEL_SMOKE_CONFIG`, output 8) |
