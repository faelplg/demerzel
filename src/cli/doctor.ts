import { readFileSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import type { Envelope } from "../core/index.ts";
import { loadConfig } from "../core/config.ts";
import type { Env } from "../core/env.ts";
import { resolveProject } from "../core/project.ts";
import { HerdrBackend, versionAtLeast } from "../herdr/backend.ts";
import { parseHerdrConfig } from "../herdr/config.ts";
import { doctorPin } from "../radiant/doctor.ts";
import { pythonVersion } from "../radiant/python.ts";
import { loginStatus } from "./doctor-login.ts";

export type DoctorCheck = { id: string; status: "ok" | "warn" | "fail" | "unknown"; message: string; fix: string | null };
export type DoctorEnvelope = Envelope & { checks: DoctorCheck[] };

function own(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value) || !Object.hasOwn(value, key)) return undefined;
  return (value as Record<string, unknown>)[key];
}

function trustStatus(cli: "claude" | "codex", home: string | undefined, checkout: string | undefined): boolean | null {
  if (home === undefined || home === "" || checkout === undefined) return null;
  try {
    if (cli === "claude") {
      const data: unknown = JSON.parse(readFileSync(join(home, ".claude.json"), "utf8"));
      const trust = own(own(own(data, "projects"), checkout), "hasTrustDialogAccepted");
      return typeof trust === "boolean" ? trust : null;
    }
    const data = Bun.TOML.parse(readFileSync(join(home, ".codex", "config.toml"), "utf8"));
    const trust = own(own(own(data, "projects"), checkout), "trust_level");
    if (trust === "trusted") return true;
    return trust === "untrusted" ? false : null;
  } catch {
    return null;
  }
}

function harnessChecks(env: Env, mainCheckout: string | undefined): DoctorCheck[] {
  return (["claude", "codex"] as const).flatMap((cli): DoctorCheck[] => {
    const name = cli === "claude" ? "Claude Code" : "Codex";
    const loginFix = cli === "claude" ? "Run claude auth login." : "Run codex login.";
    const override = env[cli === "claude" ? "CLAUDE_CONFIG_DIR" : "CODEX_HOME"];
    const login = override ? null : loginStatus(cli, env);
    const trust = override ? null : trustStatus(cli, env["HOME"], mainCheckout);
    return [
      login === true
        ? { id: `${cli}-login`, status: "ok", message: `${name} is signed in.`, fix: null }
        : {
          id: `${cli}-login`, status: "warn",
          message: login === false ? `${name} is signed out.` : `Could not confirm ${name} login.`,
          fix: `Ensure ${cli} is on PATH. ${loginFix}`,
        },
      trust === true
        ? { id: `${cli}-trust`, status: "ok", message: `${name} trusts the main checkout.`, fix: null }
        : {
          id: `${cli}-trust`, status: "warn",
          message: trust === false ? `${name} does not trust the main checkout.` : `Could not confirm ${name} trust for the main checkout.`,
          fix: `Open ${cli} in the main checkout and review its trust prompt.`,
        },
    ];
  });
}

function checkoutReference(checkout: string, home: string | undefined): string {
  const name = basename(checkout) || "/";
  if (!home || !isAbsolute(home) || resolve(home) === "/") return name;
  const fromHome = relative(home, checkout);
  if (fromHome === "") return "~";
  if (fromHome === ".." || fromHome.startsWith("../") || isAbsolute(fromHome)) return name;
  return `~/${fromHome}`;
}

function checkPython(env: Env): DoctorCheck {
  const version = pythonVersion(env);
  const id = "python3";
  const fix = "Install Python 3.9 or newer and add python3 to PATH.";
  if (version.kind === "missing") return { id, status: "fail", message: "python3 is missing from PATH.", fix };
  if (version.kind !== "version") return { id, status: "unknown", message: "Could not confirm the python3 version.", fix: null };
  const beforeMinimumMinor = version.minor < 9 || (version.minor === 9 && version.patch === 0 && version.prerelease);
  if (version.major < 3 || (version.major === 3 && beforeMinimumMinor)) {
    return { id, status: "fail", message: `${version.display} is below the required version.`, fix };
  }
  return { id, status: "ok", message: `${version.display} is on PATH.`, fix: null };
}

async function herdrChecks(block: Record<string, unknown> | null, env: Env, checkout: string | undefined): Promise<DoctorCheck[]> {
  const config = parseHerdrConfig(block);
  const fixConfig = "Fix the herdr block in Demerzel's config.json.";
  const unavailable: DoctorCheck = { id: "workspace", status: "unknown", message: "Workspace lookup needs a compatible herdr server.", fix: null };
  if (!config.ok) return [{ id: "herdr", status: "fail", message: "Demerzel has an invalid herdr configuration.", fix: fixConfig }, unavailable];

  const { session } = config.config;
  const command = session === null ? "herdr" : `herdr --session ${session}`;
  const backend = new HerdrBackend(env, config.config, { harnesses: new Map(), access: new Map() });
  const probe = await backend.probe();
  if (!probe.running) return [{
    id: "herdr", status: "fail", message: `Could not confirm a running herdr server in ${session ?? "the default session"}.`,
    fix: `Ensure herdr is on PATH and run ${command} server.`,
  }, unavailable];
  if (!probe.compatible || !probe.versionOk) return [{
    id: "herdr", status: "fail", message: "The herdr client and server do not meet Demerzel's compatibility requirements.",
    fix: `Install matching herdr client and server versions (${probe.minimum} or newer), then restart with ${command} server.`,
  }, unavailable];

  const ready: DoctorCheck = { id: "herdr", status: "ok", message: `herdr ${probe.version} is running and compatible.`, fix: null };
  if (checkout === undefined) return [ready, {
    id: "workspace", status: "fail", message: "Could not resolve the project's main checkout.",
    fix: "Ensure git is on PATH and run demerzel doctor from the consumer repository.",
  }];
  try {
    const snapshot = await backend.snapshot();
    const workspace = backend.resolveWorkspace(checkout, snapshot);
    if (workspace.ok) return [ready, {
      id: "workspace", status: "ok", message: `Found one workspace labeled ${JSON.stringify(workspace.workspace.label)}.`, fix: null,
    }];
    const shown = checkoutReference(checkout, env["HOME"]);
    const labels = config.config.workspace_labels;
    const override = labels !== undefined && Object.hasOwn(labels, checkout) ? labels[checkout] : undefined;
    const label = override ?? basename(checkout);
    if (workspace.code === "project-workspace-missing") {
      const source = override === undefined ? "main checkout directory name" : `herdr.workspace_labels for ${shown}`;
      return [ready, {
        id: "workspace", status: "fail",
        message: `No project workspace labeled ${JSON.stringify(label)} for ${shown} (source: ${source}).`,
        fix: `Create a herdr workspace with that label in the configured session, or map ${shown} in herdr.workspace_labels.`,
      }];
    }
    const matches = snapshot.workspaces.filter((w) => w.label === label).map((w) => w.id).join(", ");
    return [ready, {
      id: "workspace", status: "fail",
      message: `Project workspace label ${JSON.stringify(label)} for ${shown} matches: ${matches}.`,
      fix: `Rename or close the extra workspaces, or map ${shown} to a unique label in herdr.workspace_labels.`,
    }];
  } catch {
    return [ready, {
      id: "workspace", status: "fail", message: "Could not read the herdr workspace snapshot.",
      fix: `Inspect the snapshot with ${command} api snapshot.`,
    }];
  }
}

export async function doctor(cwd: string, inputEnv: Env): Promise<{ code: 0 | 1; envelope: DoctorEnvelope }> {
  // Git status in the Radiant gate must not refresh the index on disk.
  const env: Env = { ...inputEnv, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1" };
  const onPath = (name: string) => Bun.which(name, { PATH: env["PATH"] ?? "", cwd }) !== null;
  const executable = (id: string, fix: string): DoctorCheck => onPath(id)
    ? { id, status: "ok", message: `${id} is on PATH.`, fix: null }
    : { id, status: "fail", message: `${id} is missing from PATH.`, fix };
  const bunFix = "Install Bun 1.4.2 or newer and add bun to PATH.";
  const bun = executable("bun", bunFix);
  const checks: DoctorCheck[] = [
    bun.status === "fail" ? bun : versionAtLeast(Bun.version, "1.4.2")
      ? { id: "bun", status: "ok", message: `Bun ${Bun.version} is running this command and bun is on PATH.`, fix: null }
      : { id: "bun", status: "fail", message: `Bun ${Bun.version} is below the required version.`, fix: bunFix },
    executable("git", "Install git and add it to PATH."),
    checkPython(env),
  ];
  let project: ReturnType<typeof resolveProject> = null;
  if (checks[1]?.status === "ok") {
    try { project = resolveProject(cwd, env); } catch { /* Project identity could not be read. */ }
  }
  let config: ReturnType<typeof loadConfig> | null = null;
  try { config = loadConfig(env); } catch { /* No usable config directory. */ }
  if (config?.ok) {
    checks.push(...await herdrChecks(config.config.herdr, env, project?.mainCheckout));
    checks.push({ id: "radiant-pin", ...(project === null
      ? { status: "fail", message: "Could not locate the consumer project for the Radiant pin gate.", fix: "Run demerzel doctor from the consumer repository with git on PATH." }
      : doctorPin(config.config.radiant, project.callerRoot, env)) });
  } else {
    const fix = "Correct Demerzel's config.json and run demerzel doctor again.";
    checks.push(
      { id: "herdr", status: "fail", message: "Could not load Demerzel's configuration.", fix },
      { id: "workspace", status: "unknown", message: "Workspace lookup needs a valid herdr configuration.", fix: null },
      { id: "radiant-pin", status: "fail", message: "Could not load the Radiant configuration.", fix },
    );
  }
  checks.push(
    ...harnessChecks(env, project?.mainCheckout),
    { id: "agy-login", status: "unknown", message: "agy login needs human confirmation.", fix: "Open agy and verify sign-in." },
    { id: "agy-trust", status: "unknown", message: "agy trust needs human confirmation.", fix: "Open the main checkout in agy and verify trust." },
    { id: "agy-shim", status: "unknown", message: "This version cannot check the agy launch shim.", fix: null },
    executable("demerzel", "Run ln -s <demerzel-checkout>/src/cli.ts ~/.local/bin/demerzel if ~/.local/bin is on PATH."),
  );
  const code = checks.some((check) => check.status === "fail") ? 1 : 0;
  return { code, envelope: { ok: true, command: "doctor", tasks: [], refusal: null, checks } };
}
