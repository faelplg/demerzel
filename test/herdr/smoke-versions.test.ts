import { expect, test } from "bun:test";

import { versionClis } from "./helpers/smoke-versions.ts";

const facts = new Map([
  ["agy", { cli: "agy" }],
  ["codex", { cli: "codex" }],
  ["claude-code", { cli: "claude" }],
]);

// Fails if an agy-only run probes unselected Claude or Codex installations.
test("agy-only smoke probes herdr and agy only", () => {
  expect(versionClis(["agy"], facts)).toEqual(["herdr", "agy"]);
});
// Fails if selected adapters do not supply their actual cli or herdr is omitted.
test("mixed smoke probes both selected adapter clis", () => {
  expect(versionClis(["codex", "claude-code"], facts)).toEqual(["herdr", "codex", "claude"]);
});
// Fails if a missing cli fact is silently skipped instead of naming its harness.
test("unknown harness fails before version probes", () => {
  expect(() => versionClis(["missing-adapter"], facts)).toThrow("No cli fact for smoke harness missing-adapter");
});
// Fails if aliases for one cli cause duplicate probes or the helper hardcodes names.
test("shared cli probes are deduplicated in selection order", () => {
  const aliases = new Map([["first", { cli: "custom-cli" }], ["second", { cli: "custom-cli" }]]);
  expect(versionClis(["first", "second"], aliases)).toEqual(["herdr", "custom-cli"]);
});
