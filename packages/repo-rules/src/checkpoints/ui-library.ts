import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Checkpoint } from "../types";

// Sheet-internal subviews split out for granularity; deliberately not public API.
const INTERNAL_UI_COMPONENTS = new Set([
  "AccentPreviewStep",
  "AccentQuestionStep",
  "PalettePreview",
  "WizardStepper",
]);

const I18N_PKG_RE = /^(i18next|react-i18next|react-intl|@formatjs\/|@lingui\/)/;

/**
 * UI library component/hook colocation, exports, type-ownership, and i18n
 * boundary.
 */
export const uiLibrary: Checkpoint = ({ root, fail }) => {
  const uiComponentsDir = join(root, "packages/ui/src/components");
  const uiComponentsIndex = readFileSync(join(uiComponentsDir, "index.ts"), "utf8");
  for (const entry of readdirSync(uiComponentsDir)) {
    if (!entry.endsWith(".tsx") || entry.endsWith(".spec.tsx")) continue;
    const name = basename(entry, ".tsx");
    if (!existsSync(join(uiComponentsDir, `${name}.spec.tsx`))) {
      fail("ui-component-spec", `packages/ui/src/components/${entry} is missing ${name}.spec.tsx`);
    }
    if (!INTERNAL_UI_COMPONENTS.has(name) && !new RegExp(`\\b${name}\\b`).test(uiComponentsIndex)) {
      fail(
        "ui-component-export",
        `${name} is not exported from packages/ui/src/components/index.ts`,
      );
    }
  }

  const uiHooksDir = join(root, "packages/ui/src/hooks");
  for (const entry of readdirSync(uiHooksDir)) {
    if (!entry.endsWith(".ts") || entry.endsWith(".spec.ts") || entry === "index.ts") continue;
    const name = basename(entry, ".ts");
    if (
      !existsSync(join(uiHooksDir, `${name}.spec.ts`)) &&
      !existsSync(join(uiHooksDir, `${name}.spec.tsx`))
    ) {
      fail("ui-hook-spec", `packages/ui/src/hooks/${entry} is missing ${name}.spec.ts(x)`);
    }
  }

  for (const idxPath of ["packages/ui/src/index.ts", "packages/ui-core/src/index.ts"]) {
    const content = readFileSync(join(root, idxPath), "utf8");
    if (/export\s+.*from\s+["']@ilovecode33\/ui-types["']/.test(content)) {
      fail("ui-types-boundary", `${idxPath} must not re-export from @ilovecode33/ui-types`);
    }
  }

  for (const pkgPath of ["packages/ui/package.json", "packages/ui-core/package.json"]) {
    const pkg = JSON.parse(readFileSync(join(root, pkgPath), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    for (const dep of Object.keys(pkg.dependencies ?? {})) {
      if (I18N_PKG_RE.test(dep)) {
        fail("ui-no-i18n-dep", `${pkgPath} must not depend on i18n package "${dep}"`);
      }
    }
  }
};
