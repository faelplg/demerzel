import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Read adapter facts from the same pinned checkout used by the integration suite.
export function launchFacts() {
  const root = process.env["DEMERZEL_RADIANT_ROOT"];
  if (!root) throw new Error("Set DEMERZEL_RADIANT_ROOT to the clean pinned Radiant checkout.");
  const harnesses = new Map<string, { cli: string; efforts: string[] }>();
  for (const name of readdirSync(join(root, "adapters"))) {
    const file = join(root, "adapters", name, "provides.json");
    if (existsSync(file)) { const fact = JSON.parse(readFileSync(file, "utf8")); harnesses.set(name, { cli: fact.cli, efforts: fact.efforts }); }
  }
  const agents = JSON.parse(readFileSync(join(root, "skills/radiant-delegation/agents.json"), "utf8"));
  return { harnesses, access: new Map<string, "read" | "write">(agents.agents.map((a: { name: string; access: "read" | "write" }) => [a.name, a.access])) };
}
