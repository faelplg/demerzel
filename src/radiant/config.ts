import { isAbsolute } from "node:path";

// Spec 2.4, the integration's part of the configuration: `radiant.root` is
// required to dispatch and has no default; `branch_prefix` is optional and
// defaults to `radiant/`. The core passes this block through unread.

export type RadiantConfig = { root: string; branchPrefix: string };

export type RadiantConfigResult =
  | { ok: true; config: RadiantConfig }
  | { ok: false; code: "radiant-root-missing" | "config-invalid"; message: string };

const KNOWN = new Set(["root", "branch_prefix"]);

// Keep existing config diagnostics together until the CLI translation.
export function radiantConfigNext(code: "radiant-root-missing" | "config-invalid"): string {
  return code === "radiant-root-missing" ? "Set radiant.root to the machine's Radiant checkout in the Demerzel configuration." : "Fix the radiant block of the Demerzel configuration and run again.";
}

export function parseRadiantConfig(block: Record<string, unknown> | null): RadiantConfigResult {
  const invalid = (message: string): RadiantConfigResult => ({ ok: false, code: "config-invalid", message });
  const unknown = block === null ? [] : Object.keys(block).filter((key) => !KNOWN.has(key));
  if (unknown.length > 0) return invalid(`the radiant block has an unknown key: ${unknown.join(", ")}`);
  const root = block?.["root"];
  if (root === undefined) return { ok: false, code: "radiant-root-missing", message: "the configuration is missing radiant.root, the machine's Radiant checkout" };
  // The root becomes the absolute radiant-root pointer of the request.
  if (typeof root !== "string" || !isAbsolute(root) || /[\n\r\0]/.test(root)) return invalid("radiant.root must be an absolute path");
  // Only an absent key takes the default: null is a wrong type (finding 2
  // of the independent critique).
  const prefix = block !== null && "branch_prefix" in block ? block["branch_prefix"] : "radiant/";
  if (typeof prefix !== "string") return invalid("radiant.branch_prefix must be a string");
  return { ok: true, config: { root, branchPrefix: prefix } };
}
