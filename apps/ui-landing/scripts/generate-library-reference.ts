import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import ts from "typescript-compiler-api";
import {
  commentText,
  isReactComponent,
  nativeElement,
  parameterDocs,
  propertyDocs,
  typeText,
} from "./reference/docs";
import type { ReferenceDoc } from "./reference/types";
import { extractComponentUsage, extractHookUsage, stripExampleFence } from "./reference/usage";

const repositoryRoot = resolve(import.meta.dir, "../../..");
const appRoot = resolve(repositoryRoot, "apps/ui-landing");
const uiEntryPath = resolve(repositoryRoot, "packages/ui/src/index.ts");
const outputPath = resolve(appRoot, "src/generated-library-reference.ts");

const configPath = resolve(appRoot, "tsconfig.json");
const config = ts.readConfigFile(configPath, ts.sys.readFile);
if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));

const parsedConfig = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath));
const program = ts.createProgram({
  rootNames: parsedConfig.fileNames,
  options: parsedConfig.options,
});
const checker = program.getTypeChecker();
const uiSource = program.getSourceFile(uiEntryPath);
if (!uiSource) throw new Error(`Could not load UI exports: ${uiEntryPath}`);

const galleryPaths = [
  "src/component-details.tsx",
  "src/details/ButtonAndDisplayCards.tsx",
  "src/details/SelectionCard.tsx",
  "src/details/FormsAndNavigationCards.tsx",
  "src/details/OverlaysAndFeedbackCards.tsx",
  "src/details/MediaAndWallCards.tsx",
  "src/landing/HeroSection.tsx",
  "src/main.tsx",
];
const gallerySources = galleryPaths
  .map((relative) => program.getSourceFile(resolve(appRoot, relative)))
  .filter((source): source is ts.SourceFile => Boolean(source));
const sourcePrinter = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
const workspacePackagePath = `${resolve(repositoryRoot, "packages")}/`;

const moduleSymbol = checker.getSymbolAtLocation(uiSource);
if (!moduleSymbol) throw new Error("Could not resolve the public @ilovecode33/ui exports.");

const references: ReferenceDoc[] = [];
for (const exported of checker.getExportsOfModule(moduleSymbol)) {
  const symbol =
    exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0] ?? uiSource;
  const name = exported.getName();
  const kind = /^use[A-Z]/.test(name) ? "hook" : undefined;
  const signatures = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures();
  const signature = signatures.find((item) => kind || isReactComponent(checker, uiSource, item));
  if (!signature || (!kind && !isReactComponent(checker, uiSource, signature))) continue;

  const parameters = parameterDocs(checker, uiSource, signature, workspacePackagePath);
  const isComponent = !kind;
  const parameterType = signature.getParameters()[0]
    ? checker.getTypeOfSymbolAtLocation(
        signature.getParameters()[0],
        signature.getParameters()[0].valueDeclaration ?? declaration,
      )
    : undefined;
  const typedExample = stripExampleFence(commentText(checker, symbol, "example"));
  const sourceExample = isComponent
    ? extractComponentUsage(name, gallerySources, sourcePrinter)
    : extractHookUsage(name, program, gallerySources, workspacePackagePath, sourcePrinter);

  references.push({
    name,
    kind: isComponent ? "component" : "hook",
    description: commentText(checker, symbol),
    returnType: typeText(checker, signature.getReturnType(), declaration),
    parameters,
    props:
      isComponent && parameterType
        ? propertyDocs(checker, parameterType, workspacePackagePath)
        : [],
    nativeElement: isComponent && parameterType ? nativeElement(checker, parameterType) : undefined,
    example: typedExample || sourceExample,
  });
}

references.sort((left, right) =>
  left.kind === right.kind
    ? left.name.localeCompare(right.name)
    : left.kind === "component"
      ? -1
      : 1,
);

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `// Generated from @ilovecode33/ui exports and their TSDoc/JSDoc. Do not edit by hand.\n` +
    `type LibraryPropDoc = { name: string; type: string; optional: boolean; description: string };\n` +
    `type LibraryParameterDoc = LibraryPropDoc & { options: LibraryPropDoc[] };\n` +
    `export type LibraryReferenceEntry = { name: string; kind: 'component' | 'hook'; description: string; returnType: string; parameters: LibraryParameterDoc[]; props: LibraryPropDoc[]; nativeElement?: 'button' | 'input' | 'textarea' | 'html'; example: string };\n` +
    `export const LIBRARY_REFERENCE: LibraryReferenceEntry[] = ${JSON.stringify(references, null, 2)};\n`,
);

console.log(`Generated ${references.length} component and hook references.`);
