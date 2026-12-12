import { mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { dirname, isAbsolute, join } from "node:path";
import { isTecbotKey, policy } from "./policy.ts";

export type SettingsResult = { ok: true; settingsSha256: string } | { ok: false; message: string };
export function writeAgySettings(input: { file: string; worktree: string; home: string; trustedWorkspaces: readonly string[] }): SettingsResult {
  let temporary: string | undefined;
  try {
    if (!input.home || !isAbsolute(input.home)) throw new Error("home must be a non-empty absolute path");
    const worktree = realpathSync(input.worktree);
    const trusted = [...input.trustedWorkspaces];
    if (!trusted.includes(worktree)) trusted.push(worktree);
    const settings = {
      agentMode: policy.agentMode,
      toolPermission: policy.toolPermission,
      allowNonWorkspaceAccess: policy.allowNonWorkspaceAccess,
      trustedWorkspaces: trusted,
      permissions: { ...policy.permissions, deny: policy.permissions.deny.map((entry) => entry.replace("<HOME>", () => input.home)) },
    };
    // Check the policy as well as the emitted object, so a future policy key cannot slip through.
    if ([...Object.keys(policy), ...Object.keys(settings)].some(isTecbotKey)) throw new Error("settings cannot contain a tecbot-prefixed key");
    const text = JSON.stringify(settings, null, 2) + "\n";
    mkdirSync(dirname(input.file), { recursive: true });
    temporary = join(dirname(input.file), `.agy-settings-${randomUUID()}`);
    writeFileSync(temporary, text, { flag: "wx" });
    renameSync(temporary, input.file);
    return { ok: true, settingsSha256: createHash("sha256").update(text).digest("hex") };
  } catch (error) {
    return { ok: false, message: `${input.file}: ${error instanceof Error ? error.message : String(error)}` };
  } finally {
    if (temporary) rmSync(temporary, { force: true });
  }
}
