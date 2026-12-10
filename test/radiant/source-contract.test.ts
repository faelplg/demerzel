import { beforeAll, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { API } from "typescript/unstable/async";
import { SyntaxKind, type Expression, type Node, type SourceFile } from "typescript/unstable/ast";
import {
  isBinaryExpression, isCallExpression, isComputedPropertyName, isElementAccessExpression,
  isIdentifier, isObjectLiteralExpression, isParenthesizedExpression, isPropertyAccessExpression,
  isPropertyAssignment, isSpreadAssignment, isStringLiteral, isStringLiteralLikeNode,
  isTemplateExpression, isTemplateLiteralToken,
} from "typescript/unstable/ast/is";
import { readCatalog } from "../../src/radiant/catalog.ts";
import { radiantRoot } from "./helpers/fixture.ts";

const root = resolve(import.meta.dir, "../..");
const sources: SourceFile[] = [];
const fixturePath = "test/radiant/helpers/portuguese-source.fixture.ts";
let fixture: SourceFile;

beforeAll(async () => {
  // Use the existing TypeScript dev dependency to parse source, including
  // nested template expressions, with the same grammar used by typecheck.
  const api = new API({ cwd: root });
  try {
    const config = join(root, "tsconfig.json");
    const snapshot = await api.updateSnapshot({ openProjects: [config] });
    const program = snapshot.getProject(config)?.program;
    if (program === undefined) throw new Error("TypeScript did not open the Demerzel project");
    const parsedFixture = await program.getSourceFile(join(root, fixturePath));
    if (parsedFixture === undefined) throw new Error(`TypeScript did not parse ${fixturePath}`);
    fixture = parsedFixture;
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

function visitSources(visit: (node: Node, source: SourceFile) => void, files = sources): void {
  for (const source of files) {
    const walk = (node: Node): void => {
      visit(node, source);
      node.forEachChild(walk);
    };
    walk(source);
  }
}

const accented = /[áàâãéêíóôõúüç]/iu;
const portuguese = [
  // Usage and refusal labels, including an unaccented phrase split by +.
  /\b(?:uso(?=:)|recusa|proximo\s+passo)\b/iu,
  // Connectives and qualifiers from lifecycle and next-step messages.
  /\b(?:ou|sem|nao|ja|ainda|porque|nenhum(?:a)?)\b/iu,
  // Entity and artifact names used by snapshot, request and file messages.
  /\b(?:aba|agente|pedido|pasta|arquivo|motivo|retorno|trabalho|descarte|tarefa)\b/iu,
  // Fault and status vocabulary from validators, snapshots and Git checks.
  /\b(?:repetid[oa]s?|parado|destacado|falha|falhou|erro|invalid[oa]s?|ausente|desconhecid[oa]s?)\b/iu,
  // Verbs used in instructions or diagnostic summaries.
  /\b(?:deve(?=\s)|precisa|saiu|confira|rode)\b/iu,
];
// Ambiguous tokens such as "e", "do" and "com" are too common in identifiers
// and English prose to flag as standalone words.

type AppendLiteral = (part: { text: string; node: Node } | null) => void;

// Read adjacent literal text in source order. A dynamic operand or template
// interpolation ends the current run. Its own literals are visited separately.
function appendLiterals(node: Node, append: AppendLiteral, visit: (node: Node) => void): boolean {
  if (isParenthesizedExpression(node)) return appendLiterals(node.expression, append, visit);
  if (isStringLiteralLikeNode(node)) {
    append({ text: node.text, node });
  } else if (isTemplateExpression(node)) {
    append({ text: node.head.text, node: node.head });
    for (const span of node.templateSpans) {
      append(null);
      visit(span.expression);
      append({ text: span.literal.text, node: span.literal });
    }
  } else if (isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.PlusToken) {
    for (const operand of [node.left, node.right]) {
      if (appendLiterals(operand, append, visit)) continue;
      append(null);
      visit(operand);
    }
  } else {
    return false;
  }
  return true;
}

function portugueseLiterals(source: SourceFile): string[] {
  const findings: string[] = [];
  const visit = (node: Node): void => {
    let text = "";
    let start: Node | undefined;
    const flush = () => {
      const value = text.normalize("NFC");
      if (start !== undefined && (accented.test(value) || portuguese.some((pattern) => pattern.test(value)))) {
        const line = source.text.slice(0, start.getStart(source)).split("\n").length;
        findings.push(`${relative(root, source.fileName)}:${line}: ${JSON.stringify(text)}`);
      }
      text = "";
      start = undefined;
    };
    const append: AppendLiteral = (part) => {
      if (part === null) {
        flush();
      } else if (part.text !== "") {
        start ??= part.node;
        text += part.text;
      }
    };
    if (appendLiterals(node, append, visit)) flush();
    else node.forEachChild(visit);
  };
  visit(source);
  return findings;
}

// Protects English output. Fails on Portuguese in a literal or contiguous
// literal run. Comments and regular expressions are outside this scan.
test("AC4 source string and template literals contain no Portuguese message text", () => {
  expect(sources.flatMap(portugueseLiterals).join("\n")).toBe("");
});

// Protects whole-word, case-insensitive matching, concatenation and boundaries
// at dynamic values. Fails if any of the five planted literals is missed.
test("AC4 detects Portuguese helper arguments, redaction markers and split text", () => {
  expect(portugueseLiterals(fixture)).toEqual([
    `${fixturePath}:5: "launched ou collected"`,
    `${fixturePath}:6: " repetido"`,
    `${fixturePath}:7: "[PEDIDO]"`,
    `${fixturePath}:8: "proximo passo"`,
    `${fixturePath}:9: "ARQUIVO"`,
  ]);
});

// Protects H5. Fails if herdr uses an adapter or effort key, a non-cli adapter
// literal, or an equality or inequality comparison with a harness property.
test("herdr contains cli branches without adapter names or effort lists", () => {
  const radiant = radiantRoot();
  const adapters = join(radiant, "adapters");
  const names = readdirSync(adapters).filter((name) => existsSync(join(adapters, name, "provides.json")));
  const result = readCatalog(radiant, names);
  if (!result.ok) throw new Error(result.failure.message);

  const facts = [...result.catalog.facts.harnesses.values()];
  const cli = new Set(facts.map((fact) => fact.cli));
  const efforts = facts.flatMap((fact) => fact.efforts);
  const forbiddenLiterals = new Set([...names.filter((name) => !cli.has(name)), ...efforts]);
  const forbiddenKeys = new Set([...names, ...efforts]);
  const comparisons = new Set([
    SyntaxKind.EqualsEqualsEqualsToken, SyntaxKind.ExclamationEqualsEqualsToken,
    SyntaxKind.EqualsEqualsToken, SyntaxKind.ExclamationEqualsToken,
  ]);
  const isHarness = (expression: Expression): boolean => {
    while (isParenthesizedExpression(expression)) expression = expression.expression;
    return (isPropertyAccessExpression(expression) && expression.name.text === "harness")
      || (isElementAccessExpression(expression) && isStringLiteralLikeNode(expression.argumentExpression)
        && expression.argumentExpression.text === "harness");
  };
  const files = sources.filter((source) => relative(root, source.fileName).startsWith("src/herdr/"));
  expect(files.length).toBeGreaterThan(0);
  visitSources((node, source) => {
    const location = (at: Node) => {
      const line = source.getLineAndCharacterOfPosition(at.getStart(source)).line + 1;
      return `${relative(root, source.fileName)}:${line}`;
    };
    if (isObjectLiteralExpression(node)) {
      for (const property of node.properties) {
        if (isSpreadAssignment(property)) continue;
        const name = property.name;
        const key = isComputedPropertyName(name) ? name.expression : name;
        if (isComputedPropertyName(name) && !isStringLiteralLikeNode(key)) continue;
        if (isIdentifier(key) || isStringLiteralLikeNode(key)) {
          expect(forbiddenKeys.has(key.text), `${location(key)} key ${key.text}`).toBe(false);
        }
      }
    }
    if (isStringLiteralLikeNode(node) || isTemplateLiteralToken(node)) {
      expect(forbiddenLiterals.has(node.text), `${location(node)} literal ${node.text}`).toBe(false);
    }
    if (isBinaryExpression(node) && comparisons.has(node.operatorToken.kind)) {
      expect(isHarness(node.left) || isHarness(node.right), `${location(node)} harness comparison`).toBe(false);
    }
  }, files);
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
