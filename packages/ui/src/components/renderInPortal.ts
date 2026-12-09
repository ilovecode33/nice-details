import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders a viewport-fixed overlay directly under `document.body` so ancestor
 * stacking or containing blocks (such as `Card`'s `backdrop-filter` or route
 * `transform` transitions) never trap `position: fixed`.
 */
export function renderInPortal(node: ReactNode): ReactNode {
  if (typeof document === "undefined") return node;
  return createPortal(node, document.body);
}
