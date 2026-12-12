import { readFileSync } from "node:fs";
import { relative } from "node:path";
import type { Checkpoint } from "../types";

/** Mobile-first CSS: no desktop-first @media (max-width: ...) in CSS Modules. */
export const mobileCss: Checkpoint = ({ root, allSrcFiles, fail }) => {
  for (const file of allSrcFiles) {
    if (!file.endsWith(".module.css")) continue;
    const content = readFileSync(file, "utf8");
    if (/@media[^{]*max-width/i.test(content)) {
      fail(
        "mobile-first-css",
        `${relative(root, file)} uses @media (max-width); use mobile base + @media (min-width: 768px)`,
      );
    }
  }
};
