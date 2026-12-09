import { useCallback, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

const GAP = 8;
const EDGE = 8;

/**
 * Positions a fixed overlay panel under (or above, when there is no room) an
 * anchor element and keeps it inside the viewport. Re-measures on resize and on
 * scroll of any ancestor while `open`.
 */
export function useAnchoredPanel(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ visibility: "hidden" });

  const update = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const rect = anchor.getBoundingClientRect();
    const { width, height } = panel.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;

    const left = Math.max(EDGE, Math.min(rect.left, viewportWidth - width - EDGE));
    const below = rect.bottom + GAP;
    const fitsBelow = below + height + EDGE <= viewportHeight;
    const above = rect.top - GAP - height;
    const top = fitsBelow || above < EDGE ? below : above;

    setStyle({ position: "fixed", top, left, visibility: "visible" });
  }, [anchorRef, panelRef]);

  useLayoutEffect(() => {
    if (!open) {
      setStyle({ visibility: "hidden" });
      return;
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, update]);

  return style;
}
