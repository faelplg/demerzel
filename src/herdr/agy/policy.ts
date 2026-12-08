// Session policy only. Tool-call decisions remain in the user's Python guard.
export const policy = {
  agentMode: "auto",
  allowNonWorkspaceAccess: true,
  permissions: {
    allow: [
      "command(git status)", "command(git diff)", "command(git log)",
      "command(git show)", "command(git branch)", "command(git rev-parse)",
      "command(rg)", "command(ls)", "command(cat)", "command(head)",
      "command(bun run typecheck)", "command(regex:bun run lint(:.*)?)",
      "command(bun test)", "command(regex:bun run test(:.*)?)", "command(bun run check)",
      "command(regex:DEMERZEL_RADIANT_ROOT=\\S+ bun run check)",
      "command(bun run scenario:herdr)", "command(python3 -m pytest)",
      "command(python3 -m unittest)", "command(python3 validators/check_repository.py)",
      "command(swift build -c release --package-path app)",
    ],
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
