import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ReferenceDoc } from "./types";

export async function readExampleSource(
  examplesDir: string,
  kind: ReferenceDoc["kind"],
  name: string,
): Promise<string> {
  const folder = kind === "component" ? "components" : "hooks";
  const filePath = resolve(examplesDir, folder, `${name}.tsx`);
  try {
    return (await readFile(filePath, "utf8")).trim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw error;
  }
}
