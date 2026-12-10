import { constants, accessSync, appendFileSync, copyFileSync, lstatSync, mkdirSync, readFileSync, writeFileSync, type Stats } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Env } from "../../core/env.ts";
import { git } from "../../core/git.ts";
import { guardFiles, guardState, isTecbotKey } from "./policy.ts";

export type GuardResult = { ok: true } | { ok: false; step: string; message: string };
type Installed = { ok: true; hooksSha256: string } | { ok: false; step: string; message: string };
const sha256 = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex");
// Names what lstat found, so a refusal explains the actual input.
function found(stat: Stats): string {
  if (stat.isSymbolicLink()) return "a symlink";
  if (stat.isDirectory()) return "a directory";
  return stat.isFile() ? "a regular file" : "another file type";
}
function expectType(stat: Stats, directory: boolean): void {
  if (directory ? !stat.isDirectory() : !stat.isFile()) throw new Error(`expected ${directory ? "a real directory" : "a regular file"}, found ${found(stat)}`);
}
function regular(file: string, executable = false): void {
  expectType(lstatSync(file), false);
  if (executable) accessSync(file, constants.X_OK);
}
// Only a missing path is absent. A dangling symlink is still a destination.
function destination(file: string, directory = false): boolean {
  let stat;
  try { stat = lstatSync(file); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
  expectType(stat, directory);
  return true;
}
function settingsObject(bytes: Buffer): void {
  const data: unknown = JSON.parse(bytes.toString("utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("expected a JSON object");
  if (Object.keys(data).some(isTecbotKey)) throw new Error("tecbot-prefixed settings key");
}
export function installGuard(input: { worktree: string; guardDir: string; autoApprove: boolean; env: Env }): Installed {
  const directory = join(input.worktree, guardFiles.directory);
  const hooks = join(directory, guardFiles.hooks), source = join(input.guardDir, guardFiles.hooks);
  let step = "guard-source", file = join(input.guardDir, guardFiles.script);
  try {
    regular(file, true);
    file = source;
    regular(source);
    step = "tracked-agents"; file = directory;
    const tracked = git(input.worktree, ["ls-files", "--", guardFiles.directory], input.env);
    if (tracked.code !== 0) throw new Error(`git ls-files failed: ${tracked.stderr}`);
    if (tracked.stdout) throw new Error("tracked entries; merge by hand");
    step = "existing-directory"; file = directory;
    destination(directory, true);
    step = "existing-hooks"; file = hooks;
    if (destination(hooks) && !readFileSync(hooks).equals(readFileSync(source))) throw new Error("exists and differs");
    step = "existing-state"; file = join(directory, guardFiles.state);
    destination(file);
    // lstat follows a symlinked parent, so info is checked before exclude.
    step = "existing-exclude"; file = input.worktree;
    const common = git(input.worktree, ["rev-parse", "--path-format=absolute", "--git-common-dir"], input.env);
    if (common.code !== 0 || !common.stdout) throw new Error(`git common directory failed: ${common.stderr}`);
    const info = join(common.stdout, "info"), exclude = join(info, "exclude");
    file = info;
    const infoExists = destination(info, true);
    file = exclude;
    const excludeExists = infoExists && destination(exclude);
    step = "copy-hooks"; file = hooks;
    mkdirSync(directory, { recursive: true });
    copyFileSync(source, hooks);
    const hooksSha256 = sha256(hooks);
    step = "exclude"; file = info;
    if (!infoExists) mkdirSync(info);
    file = exclude;
    const text = excludeExists ? readFileSync(exclude, "utf8") : "";
    const entry = `${guardFiles.directory}/`;
    if (!text.split("\n").includes(entry)) appendFileSync(exclude, `${text && !text.endsWith("\n") ? "\n" : ""}${entry}\n`);
    step = "guard-state"; file = join(directory, guardFiles.state);
    writeFileSync(join(directory, guardFiles.state), guardState(input.autoApprove));
    step = "status"; file = directory;
    const status = git(input.worktree, ["status", "--porcelain", "--", guardFiles.directory], input.env);
    if (status.code !== 0 || status.stdout) throw new Error(`git status is not empty: ${status.stderr || status.stdout}`);
    return { ok: true, hooksSha256 };
  } catch (error) {
    return { ok: false, step, message: `${file}: ${error instanceof Error ? error.message : String(error)}` };
  }
}
export function checkGuard(input: { worktree: string; guardDir: string; hooksSha256: string; autoApprove: boolean; settingsFile: string; settingsSha256: string }): GuardResult {
  const directory = join(input.worktree, guardFiles.directory);
  let file = directory;
  try {
    expectType(lstatSync(directory), true);
    file = join(directory, guardFiles.hooks);
    regular(file);
    if (sha256(file) !== input.hooksSha256) throw new Error("hooks SHA-256 changed");
    file = join(directory, guardFiles.state);
    regular(file);
    if (readFileSync(file, "utf8") !== guardState(input.autoApprove)) throw new Error("guard state content changed");
    file = input.settingsFile;
    regular(file);
    const settings = readFileSync(file);
    settingsObject(settings);
    if (createHash("sha256").update(settings).digest("hex") !== input.settingsSha256) throw new Error("settings SHA-256 changed");
    file = join(input.guardDir, guardFiles.script);
    regular(file, true);
    return { ok: true };
  } catch (error) {
    return { ok: false, step: "check", message: `${file}: ${error instanceof Error ? error.message : String(error)}` };
  }
}
