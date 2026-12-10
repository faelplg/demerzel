import { isAbsolute } from "node:path";
import { guardEnvironment } from "./agy/policy.ts";
// The herdr configuration is adapter-owned. Validation never reads mapped paths.
const SESSION = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const CONTROL = /[\x00-\x1f\x7f]/;
const KNOWN = new Set(["session", "workspace_labels", "launch"]);

export type AgyConfig = { guard_dir: string; trusted_workspaces?: string[]; auto_approve_allowlist?: boolean; path_prepend?: string[]; env?: Record<string, string> };
export type HerdrConfig = { launch?: { agy?: AgyConfig }; session: string | null; workspace_labels?: Record<string, string> };

export function parseHerdrConfig(block: Record<string, unknown> | null): { ok: true; config: HerdrConfig } | { ok: false; message: string } {
  if (block === null) return { ok: true, config: { session: null } };
  const unknown = Object.keys(block).filter((key) => !KNOWN.has(key));
  if (unknown.length > 0) return { ok: false, message: `Unknown herdr keys: ${unknown.map((key) => JSON.stringify(key)).join(", ")}` };
  const session = block["session"];
  if (session !== undefined && (typeof session !== "string" || !SESSION.test(session))) return { ok: false, message: `herdr.session must match ${SESSION.source}` };
  const config: HerdrConfig = { session: typeof session === "string" ? session : null };
  if (Object.hasOwn(block, "workspace_labels")) {
    const labels = block["workspace_labels"];
    if (labels === null || typeof labels !== "object" || Array.isArray(labels)) return { ok: false, message: "herdr.workspace_labels must be an object of absolute paths to labels" };
    for (const [key, value] of Object.entries(labels)) {
      const invalid = (rule: string) => ({ ok: false as const, message: `herdr.workspace_labels key ${JSON.stringify(key)}: ${rule}` });
      if (!key.startsWith("/") || CONTROL.test(key) || key.slice(1).split("/").some((part) => part === "" || part === "." || part === "..")) return invalid("must be an absolute slash-separated path without empty, dot, dot-dot or control-character segments or a trailing slash");
      if (typeof value !== "string" || [...value].length < 1 || [...value].length > 128 || CONTROL.test(value) || value.trim() !== value) return invalid("label must be a string of 1 to 128 characters without control characters or surrounding whitespace");
    }
    config.workspace_labels = labels as Record<string, string>;
  }
  if (Object.hasOwn(block, "launch")) {
    const launch = block["launch"];
    const invalid = (key: string, rule: string) => ({ ok: false as const, message: `herdr.launch${key ? ` ${key}` : ""}: ${rule}` });
    const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
    const path = (v: unknown): v is string => typeof v === "string" && isAbsolute(v) && !CONTROL.test(v);
    if (!object(launch)) return invalid("", "must be an object");
    for (const key of Object.keys(launch)) if (key !== "agy") return invalid(JSON.stringify(key), "unknown key");
    config.launch = {};
    if (Object.hasOwn(launch, "agy")) {
      const agy = launch["agy"];
      if (!object(agy)) return invalid("agy", "must be an object");
      const known = new Set(["guard_dir", "trusted_workspaces", "auto_approve_allowlist", "path_prepend", "env"]);
      for (const key of Object.keys(agy)) if (!known.has(key)) return invalid(`agy ${JSON.stringify(key)}`, "unknown key");
      if (!path(agy["guard_dir"])) return invalid("agy.guard_dir", "must be an absolute path without control characters");
      for (const key of ["trusted_workspaces", "path_prepend"]) {
        if (!Object.hasOwn(agy, key)) continue;
        const list = agy[key];
        if (!Array.isArray(list)) return invalid(`agy.${key}`, "must be an array of absolute paths");
        const pathPrepend = key === "path_prepend";
        const rule = `must be an absolute path without control characters${pathPrepend ? " or a path separator colon" : ""}`;
        for (const [i, item] of list.entries()) {
          if (!path(item) || (pathPrepend && item.includes(":"))) return invalid(`agy.${key}[${i}]`, rule);
        }
        if (key === "trusted_workspaces" && new Set(list).size !== list.length) return invalid(`agy.${key}`, "must contain unique paths");
      }
      if (Object.hasOwn(agy, "auto_approve_allowlist") && typeof agy["auto_approve_allowlist"] !== "boolean") return invalid("agy.auto_approve_allowlist", "must be a boolean");
      if (Object.hasOwn(agy, "env")) {
        const env = agy["env"];
        if (!object(env)) return invalid("agy.env", "must be an object");
        const reserved: readonly string[] = ["HOME", "PATH", guardEnvironment.autoApprove, ...guardEnvironment.cleared];
        for (const [key, value] of Object.entries(env)) {
          if (!/^[A-Z_][A-Z0-9_]*$/.test(key) || reserved.includes(key)) return invalid(`agy.env ${JSON.stringify(key)}`, "must be an uppercase environment name other than reserved variables");
          if (typeof value !== "string" || CONTROL.test(value)) return invalid(`agy.env ${JSON.stringify(key)}`, "must be a string without control characters");
        }
      }
      config.launch.agy = agy as AgyConfig;
    }
  }
  return { ok: true, config };
}
