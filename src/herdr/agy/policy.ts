// Session policy only. Tool-call decisions remain in the user's Python guard.
// Default mode with proceed-in-sandbox: commands run inside agy's terminal
// sandbox without asking, and leaving it (BypassSandbox) asks, which a
// headless session denies. Auto mode approves BypassSandbox with no human,
// and a command(...) allow also lets that command run outside the sandbox
// (#113, research addendum of 2026-12-12), so allow holds no command rule.
export const policy = {
  agentMode: "",
  toolPermission: "proceed-in-sandbox",
  allowNonWorkspaceAccess: true,
  permissions: {
    allow: [] as string[],
    ask: ["command(git push)", "command(git commit)", "command(git reset)", "command(git checkout)", "command(git rebase)", "command(rm)"],
    deny: ["command(sudo)", "command(rm -rf)", "write_file(.env)", "write_file(<HOME>/.ssh)"],
  },
};
export const guardFiles = { directory: ".agents", hooks: "hooks.json", state: "tecbot-guard.json", script: "agy-guard.py" };
export const guardEnvironment = {
  autoApprove: "TECBOT_AGY_AUTO_APPROVE",
  cleared: ["TECBOT_AGY_SETTINGS", "TECBOT_AGY_ALLOWLIST", "TECBOT_AGY_INBOX", "TECBOT_AGY_GUARD_LOG"],
} as const;
export const isTecbotKey = (key: string): boolean => /^tecbot/i.test(key);
export const guardState = (enabled: boolean): string => JSON.stringify({ autoApproveAllowlist: enabled }, null, 2) + "\n";
