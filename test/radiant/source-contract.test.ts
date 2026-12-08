import { beforeAll, expect, test } from "bun:test";
import { join, relative, resolve } from "node:path";
import { API } from "typescript/unstable/async";
import type { Node, SourceFile } from "typescript/unstable/ast";
import { isCallExpression, isIdentifier, isPropertyAssignment, isStringLiteral, isStringLiteralLikeNode, isTemplateLiteralLikeNode } from "typescript/unstable/ast/is";

const root = resolve(import.meta.dir, "../..");
const sources: SourceFile[] = [];

beforeAll(async () => {
  // Use the existing TypeScript dev dependency to parse source, including
  // nested template expressions, with the same grammar used by typecheck.
  const api = new API({ cwd: root });
  try {
    const config = join(root, "tsconfig.json");
    const snapshot = await api.updateSnapshot({ openProjects: [config] });
    const program = snapshot.getProject(config)?.program;
    if (program === undefined) throw new Error("TypeScript did not open the Demerzel project");
    const files = new Bun.Glob("**/*.ts").scanSync({ cwd: join(root, "src") });
    for (const file of [...files].sort()) {
      const source = await program.getSourceFile(join(root, "src", file));
      if (source === undefined) throw new Error(`TypeScript did not parse src/${file}`);
      sources.push(source);
    }
  } finally {
    await api.close();
  }
});

function visitSources(visit: (node: Node, source: SourceFile) => void): void {
  for (const source of sources) {
    const walk = (node: Node): void => {
      visit(node, source);
      node.forEachChild(walk);
    };
    walk(source);
  }
}

// Protects English output. Fails if a Portuguese string or template fragment
// is added to src. Comments and regular expressions are outside this scan.
test("AC4 source string and template literals contain no Portuguese message text", () => {
  const accented = /[áàâãéêíóôõúüç]/iu;
  const words = /\b(?:uso(?=:)|nenhum(?:a)?|erro|invalid[oa]s?|recusa|pr[oó]ximo passo|falhou|ausente|deve(?=\s)|porque|precisa|tarefa|desconhecid[oa]s?|saiu|confira|rode)\b/iu;
  const findings = new Set<string>();
  visitSources((node, source) => {
    if (!isStringLiteralLikeNode(node) && !isTemplateLiteralLikeNode(node)) return;
    const value = node.text.normalize("NFC");
    if (!accented.test(value) && !words.test(value)) return;
    const line = source.text.slice(0, node.getStart(source)).split("\n").length;
    findings.add(`${relative(root, source.fileName)}:${line}: ${JSON.stringify(node.text)}`);
  });
  expect([...findings].join("\n")).toBe("");
});

// Protects the refusal codes of origin/main at 3298791. Fails if a producer
// adds, removes or changes a literal code. Counts also catch replacing one
// occurrence with another code already in the set.
test("AC6 refusal producers keep the full set of main's codes", () => {
  const counts: Record<string, number> = {};
  visitSources((node, source) => {
    const file = relative(root, source.fileName);
    const call = isCallExpression(node) && isIdentifier(node.expression)
      && ["refuse", "refusalEnvelope"].includes(node.expression.text);
    // These modules produce the code/message/next records passed to refuse.
    const producer = file.startsWith("src/radiant/") || file === "src/core/workspace.ts";
    const property = producer && isPropertyAssignment(node) && isIdentifier(node.name) && node.name.text === "code";
    const value = call ? node.arguments[1] : property ? node.initializer : undefined;
    if (value !== undefined && isStringLiteral(value)) {
      counts[value.text] = (counts[value.text] ?? 0) + 1;
    }
  });
  expect(counts).toEqual({
    "agent-name-taken": 1,
    "approval-required": 1,
    "backend-unavailable": 2,
    "backend-version": 1,
    "branch-exists": 1,
    "config-invalid": 4,
    "contract-not-found": 2,
    "dependency-pending": 1,
    "harness-without-adapter": 1,
    "no-viable-candidate": 1,
    "not-a-project": 2,
    "pin-mismatch": 2,
    "project-config-invalid": 1,
    "project-locked": 1,
    "project-workspace-ambiguous": 1,
    "project-workspace-missing": 1,
    "radiant-root-missing": 1,
    "reports-not-ignored": 1,
    "request-already-sent": 1,
    "routing-invalid": 2,
    "tab-not-owned": 1,
    "task-busy": 1,
    "task-exists": 1,
    "task-invalid": 8,
    "task-lost": 1,
    "task-not-found": 1,
    "task-working": 1,
    "unit-not-found": 2,
    "units-invalid": 1,
    "usage-invalid": 1,
    "validator-failed": 2,
    "worktree-exists": 1,
    "writes-overlap": 1,
    "wrong-lifecycle": 1,
  });
});
