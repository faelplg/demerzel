import { expect, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("sandbox removes its dz-core directory when setup fails; fails if cleanup requires a returned sandbox", () => {
  const root = mkdtempSync(join(tmpdir(), "dmz-cleanup-test-"));
  try {
    const script = `import { sandbox } from ${JSON.stringify(join(import.meta.dir, "helpers/sandbox.ts"))}; sandbox();`;
    const p = Bun.spawnSync([process.execPath, "-e", script], {
      env: { ...process.env, PATH: root, TMPDIR: root }, stdout: "pipe", stderr: "pipe",
    });
    expect(p.exitCode).not.toBe(0);
    expect(p.stderr.toString()).toContain("git");
    expect(readdirSync(root)).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
