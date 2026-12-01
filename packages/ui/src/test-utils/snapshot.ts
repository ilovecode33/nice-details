import { expect } from "bun:test";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";

/**
 * Render one component and assert its structural snapshot: tags, roles, ARIA,
 * `data-ui` slots and CSS Module classes. React's generated ids are replaced
 * with a stable `ID` placeholder because they are an implementation detail of
 * render order, not component API.
 */
export function expectComponentSnapshot(element: ReactElement): void {
  // Providers persist theme/accent/locale; clear them so the snapshot does not
  // depend on which tests ran before it in the same spec file.
  window.localStorage.clear();
  const root = document.documentElement;
  root.removeAttribute("data-theme");
  root.removeAttribute("data-accent");
  root.removeAttribute("lang");
  root.style.cssText = "";

  const { baseElement } = render(element);
  const clone = baseElement.cloneNode(true) as HTMLElement;
  for (const node of [clone, ...Array.from(clone.querySelectorAll("*"))]) {
    for (const attribute of Array.from(node.attributes)) {
      // React 19 emits `_r_<base32>_` (`_r_2_`, `_r_k_`, `_r_1a_`); older versions or an
      // identifierPrefix emit `«r2»` / `r2`. The counter depends on how many components the
      // process rendered before, so every spelling has to go, digits or not. The Button halo
      // anchor is derived from the same id, so it is rewritten with it.
      const normalized = attribute.value
        .replace(/_r_[0-9a-z]+_|«r[0-9a-z]+»|\br[0-9a-z]+\b/gi, "ID")
        .replace(/--btn-halo-[0-9a-z]*/gi, "--btn-halo-ID");
      if (normalized !== attribute.value) node.setAttribute(attribute.name, normalized);
    }
  }
  // Bun snapshots strings reliably; the class attributes and ARIA are what the
  // structural assertions care about.
  expect(clone.outerHTML).toMatchSnapshot();
}
