import { resolve } from "node:path";
import ts from "typescript-compiler-api";

export function stripExampleFence(example: string): string {
  return example
    .replace(/^\s*```(?:tsx?|jsx?)?\s*\n?/, "")
    .replace(/\n?\s*```\s*$/, "")
    .trim();
}

export function extractComponentUsage(
  name: string,
  gallerySources: readonly ts.SourceFile[],
  printer: ts.Printer,
): string {
  for (const source of gallerySources) {
    let found: ts.JsxElement | ts.JsxSelfClosingElement | undefined;
    const visit = (node: ts.Node) => {
      if (found) return;
      if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
        if (ts.isIdentifier(node.tagName) && node.tagName.text === name) {
          const parent = node.parent;
          if (ts.isJsxSelfClosingElement(node)) found = node;
          else if (ts.isJsxElement(parent)) found = parent;
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    if (!found) continue;

    const opening = ts.isJsxElement(found) ? found.openingElement : found;
    const openingText = printer.printNode(ts.EmitHint.Unspecified, opening, source);
    if (ts.isJsxSelfClosingElement(found)) return openingText;
    const closing = found.closingElement.tagName.getText(source);
    return `${openingText}\n  {/* content */}\n</${closing}>`;
  }
  return "";
}

export function extractHookUsage(
  name: string,
  program: ts.Program,
  gallerySources: readonly ts.SourceFile[],
  workspacePackagePath: string,
  printer: ts.Printer,
): string {
  const sourceFiles = [
    ...gallerySources,
    ...program
      .getSourceFiles()
      .filter((source) => resolve(source.fileName).startsWith(workspacePackagePath))
      .filter((source) => !/\.(?:spec|test)\.[cm]?[jt]sx?$/.test(source.fileName)),
  ];

  for (const source of sourceFiles) {
    let statement: ts.VariableStatement | ts.ExpressionStatement | undefined;
    const visit = (node: ts.Node) => {
      if (statement) return;
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === name
      ) {
        const parent = node.parent;
        if (ts.isVariableDeclaration(parent) && ts.isVariableStatement(parent.parent.parent)) {
          statement = parent.parent.parent;
        } else if (ts.isExpressionStatement(parent)) {
          statement = parent;
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    if (statement) return printer.printNode(ts.EmitHint.Unspecified, statement, source).trim();
  }
  return "";
}
