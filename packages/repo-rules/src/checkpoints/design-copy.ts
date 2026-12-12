import { readFileSync } from "node:fs";
import { relative } from "node:path";
import type { Checkpoint } from "../types";

/** Design-principle copy must not leak into end-user app source. */
export const designCopy: Checkpoint = ({ root, appFiles, fail }) => {
  for (const file of appFiles) {
    const rel = relative(root, file);
    if (!rel.includes("/src/") || /\.spec\.tsx?$/.test(rel)) continue;
    const content = readFileSync(file, "utf8");
    const match = content.match(/mobile-first|touch-first|human-interface-guidelines|44pt/i);
    if (match) {
      fail("no-principle-copy-in-apps", `${rel} contains "${match[0]}"`);
    }
  }
};
