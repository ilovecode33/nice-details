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
import { readExampleSource } from "./reference/usage";

const repositoryRoot = resolve(import.meta.dir, "../../..");
const appRoot = resolve(repositoryRoot, "apps/ui-landing");
const uiEntryPath = resolve(repositoryRoot, "packages/ui/src/index.ts");
const examplesDir = resolve(appRoot, "src/examples");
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

const workspacePackagePath = `${resolve(repositoryRoot, "packages")}/`;

const moduleSymbol = checker.getSymbolAtLocation(uiSource);
if (!moduleSymbol) throw new Error("Could not resolve the public @ilovecode33/ui exports.");

const references: ReferenceDoc[] = [];
for (const exported of checker.getExportsOfModule(moduleSymbol)) {
  const symbol =
    exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0] ?? uiSource;
  const name = exported.getName();
  const isHook = /^use[A-Z]/.test(name);
  const signatures = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures();
  const signature = signatures.find((item) => isHook || isReactComponent(checker, uiSource, item));
  if (!signature || (!isHook && !isReactComponent(checker, uiSource, signature))) continue;

  const parameters = parameterDocs(checker, uiSource, signature, workspacePackagePath);
  const kind: ReferenceDoc["kind"] = isHook ? "hook" : "component";
  const isComponent = kind === "component";
  const parameterType = signature.getParameters()[0]
    ? checker.getTypeOfSymbolAtLocation(
        signature.getParameters()[0],
        signature.getParameters()[0].valueDeclaration ?? declaration,
      )
    : undefined;
  const example = await readExampleSource(examplesDir, kind, name);

  references.push({
    name,
    kind,
    description: commentText(checker, symbol),
    returnType: typeText(checker, signature.getReturnType(), declaration),
    parameters,
    props:
      isComponent && parameterType
        ? propertyDocs(checker, parameterType, workspacePackagePath)
        : [],
    nativeElement: isComponent && parameterType ? nativeElement(checker, parameterType) : undefined,
    example,
  });
}

references.sort((left, right) =>
  left.kind === right.kind
    ? left.name.localeCompare(right.name)
    : left.kind === "component"
      ? -1
      : 1,
);

const missingExamples = references.filter((entry) => !entry.example).map((entry) => entry.name);
if (missingExamples.length > 0) {
  console.warn(`Missing standalone example files for: ${missingExamples.join(", ")}`);
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `// Generated from @ilovecode33/ui exports and standalone examples in src/examples/. Do not edit by hand.\n` +
    `type LibraryPropDoc = { name: string; type: string; optional: boolean; description: string };\n` +
    `type LibraryParameterDoc = LibraryPropDoc & { options: LibraryPropDoc[] };\n` +
    `export type LibraryReferenceEntry = { name: string; kind: 'component' | 'hook'; description: string; returnType: string; parameters: LibraryParameterDoc[]; props: LibraryPropDoc[]; nativeElement?: 'button' | 'input' | 'textarea' | 'html'; example: string };\n` +
    `export const LIBRARY_REFERENCE: LibraryReferenceEntry[] = ${JSON.stringify(references, null, 2)};\n`,
);

console.log(`Generated ${references.length} component and hook references.`);
