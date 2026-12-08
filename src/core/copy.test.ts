import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !n.includes(".test.") ? [p] : []; });

it("has no dash characters in anything a grower reads", () => {
  const bad: string[] = [];
  for (const f of [...files("src"), ...files("app")]) {
    const walk = (n: ts.Node) => {
      if (ts.isStringLiteralLike(n) || ts.isJsxText(n) || n.kind === ts.SyntaxKind.TemplateHead || n.kind === ts.SyntaxKind.TemplateMiddle || n.kind === ts.SyntaxKind.TemplateTail) {
        const text = (n as ts.StringLiteral).text;
        if (/[‒-―]|--|\s-\s/.test(text)) bad.push(`${f}: ${text.slice(0, 80)}`);
      }
      ts.forEachChild(n, walk);
    };
    walk(ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true));
  }
  expect(bad).toEqual([]);
});
