import { resolve } from "node:path";
import ts from "typescript-compiler-api";
import type { ParameterDoc, PropDoc, ReferenceDoc } from "./types";

export function commentText(checker: ts.TypeChecker, symbol: ts.Symbol, tagName?: string): string {
  const tag = tagName && symbol.getJsDocTags(checker).find((item) => item.name === tagName);
  if (tag?.text)
    return tag.text
      .map((part) => part.text)
      .join("")
      .trim();
  return tagName ? "" : ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim();
}

export function typeText(checker: ts.TypeChecker, type: ts.Type, location: ts.Node): string {
  return checker.typeToString(
    type,
    location,
    ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
  );
}

export function propertyDocs(
  checker: ts.TypeChecker,
  type: ts.Type,
  workspacePackagePath: string,
): PropDoc[] {
  return checker.getPropertiesOfType(type).flatMap((property) => {
    const declaration = property.valueDeclaration ?? property.declarations?.[0];
    if (
      !declaration ||
      !resolve(declaration.getSourceFile().fileName).startsWith(workspacePackagePath)
    ) {
      return [];
    }

    const propertyType = checker.getTypeOfSymbolAtLocation(property, declaration);
    return [
      {
        name: property.getName(),
        type: typeText(checker, propertyType, declaration),
        optional: Boolean(property.flags & ts.SymbolFlags.Optional),
        description: ts.displayPartsToString(property.getDocumentationComment(checker)).trim(),
      },
    ];
  });
}

export function nativeElement(
  checker: ts.TypeChecker,
  type: ts.Type,
): ReferenceDoc["nativeElement"] {
  const names = new Set<string>();
  const visited = new Set<ts.Type>();
  const visit = (current: ts.Type) => {
    if (visited.has(current)) return;
    visited.add(current);
    if (current.aliasSymbol) names.add(current.aliasSymbol.getName());
    if (current.getSymbol()) names.add(current.getSymbol()!.getName());
    if (checker.isArrayType(current)) visit(checker.getElementTypeOfArrayType(current));
    if (current.flags & ts.TypeFlags.Object) {
      for (const base of checker.getBaseTypes(current as ts.InterfaceType)) visit(base);
    }
  };
  visit(type);
  if ([...names].some((name) => name.includes("InputHTMLAttributes"))) return "input";
  if ([...names].some((name) => name.includes("TextareaHTMLAttributes"))) return "textarea";
  if ([...names].some((name) => name.includes("ButtonHTMLAttributes"))) return "button";
  if ([...names].some((name) => name === "HTMLAttributes")) return "html";
  return undefined;
}

export function isReactComponent(
  checker: ts.TypeChecker,
  uiSource: ts.SourceFile,
  signature: ts.Signature,
): boolean {
  const returnType = signature.getReturnType();
  const printed = typeText(checker, returnType, signature.getDeclaration() ?? uiSource);
  return /(?:^|[.\s])(?:Element|ReactElement|ReactNode)(?:<|\b)/.test(printed);
}

export function parameterDocs(
  checker: ts.TypeChecker,
  uiSource: ts.SourceFile,
  signature: ts.Signature,
  workspacePackagePath: string,
): ParameterDoc[] {
  return signature.getParameters().map((parameter) => {
    const declaration =
      parameter.valueDeclaration ??
      parameter.declarations?.[0] ??
      signature.getDeclaration() ??
      uiSource;
    const parameterType = checker.getTypeOfSymbolAtLocation(parameter, declaration);
    const options = propertyDocs(checker, parameterType, workspacePackagePath);
    return {
      name: parameter.getName().startsWith("__")
        ? options.length
          ? "options"
          : "props"
        : parameter.getName(),
      type: typeText(checker, parameterType, declaration),
      optional: Boolean(parameter.flags & ts.SymbolFlags.Optional),
      description: ts.displayPartsToString(parameter.getDocumentationComment(checker)).trim(),
      options,
    };
  });
}
