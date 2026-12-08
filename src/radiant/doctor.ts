import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Env } from "../core/env.ts";
import { git } from "../core/git.ts";
import { parseRadiantConfig } from "./config.ts";
import { checkProject } from "./validators.ts";

type PinCheck = { status: "ok" | "warn" | "fail"; message: string; fix: string | null };

export function doctorPin(block: Record<string, unknown> | null, project: string, env: Env): PinCheck {
  const config = parseRadiantConfig(block);
  if (!config.ok) return {
    status: "fail", message: "Demerzel has no valid Radiant configuration.",
    fix: "Set radiant.root to the absolute path of a clean Radiant checkout in Demerzel's config.json.",
  };
  const { root } = config.config;
  const gate = checkProject(root, project, env);
  if (gate.ok) return { status: "ok", message: `Radiant is at the project pin ${gate.pin}.`, fix: null };
  const failed: PinCheck = {
    status: "fail", message: "The Radiant pin gate did not pass.",
    fix: "Check the pin and paths with python3 <radiant-checkout>/validators/check_project.py <project-checkout>.",
  };
  if (!gate.revisionMismatch) return failed;

  // The validator already diagnosed a revision mismatch. Read the two
  // commits only to report them and classify their tree difference.
  try {
    const pin: unknown = JSON.parse(readFileSync(join(project, ".radiant.json"), "utf8"))?.radiant_revision;
    const head = git(root, ["rev-parse", "--verify", "HEAD"], env);
    if (typeof pin !== "string" || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(pin) || head.code !== 0 || head.stdout === pin) return failed;
    const message = `Radiant checkout ${head.stdout} differs from project pin ${pin}.`;
    const fix = `Run git -C <radiant-checkout> switch --detach ${pin} using a clean checkout that contains the pin.`;
    const pinned = git(root, ["rev-parse", "--verify", "--quiet", `${pin}^{commit}`], env);
    if (pinned.code !== 0 || pinned.stdout !== pin) return { status: "fail", message: `${message} The checkout does not contain the pin commit.`, fix };
    const diff = git(root, ["diff", "--ignore-submodules=none", "--no-renames", "--no-ext-diff", "--no-textconv", "--name-only", "-z", pin, head.stdout, "--"], env);
    if (diff.code !== 0) return { status: "fail", message: `${message} Could not compare the trees.`, fix };
    const paths = diff.stdout.split("\0").filter(Boolean);
    if (paths.length === 0) return { status: "fail", message: `${message} The trees are identical but the commits differ.`, fix };
    if (!paths.every((path) => path.startsWith(".github/"))) return { status: "fail", message, fix };
    // The pin gate returns its revision mismatch before checking for dirt.
    const status = git(root, ["status", "--porcelain", "--untracked-files=all"], env);
    if (status.code !== 0) return { status: "fail", message: `${message} Could not check the checkout for local changes.`, fix };
    if (status.stdout !== "") return { status: "fail", message: `${message} The Radiant checkout also has local changes.`, fix };
    return { status: "warn", message: `${message} The difference is CI-only.`, fix };
  } catch {
    return failed;
  }
}
