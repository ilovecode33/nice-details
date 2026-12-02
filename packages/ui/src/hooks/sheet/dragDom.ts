export function isDesktopViewport(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(min-width: 768px)").matches
  );
}

export function hasScrollableAncestor(target: EventTarget | null, boundary: HTMLElement): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== boundary) {
    if (node.scrollHeight > node.clientHeight && node.scrollTop > 0) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export function applyDragStyles(
  sheet: HTMLDivElement | null,
  panel: HTMLDivElement | null,
  offset: number,
  panelHeight: number,
): void {
  if (!panel) return;
  panel.style.setProperty("--sheet-drag-y", `${offset}px`);
  if (sheet) {
    const opacity = Math.max(0.25, 1 - (offset / Math.max(1, panelHeight)) * 0.75);
    sheet.style.setProperty("--sheet-scrim-opacity", String(opacity));
  }
}

export function clearDragStyles(sheet: HTMLDivElement | null, panel: HTMLDivElement | null): void {
  panel?.style.removeProperty("--sheet-drag-y");
  sheet?.style.removeProperty("--sheet-scrim-opacity");
}
