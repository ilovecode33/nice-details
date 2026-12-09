import { createElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import foundationStyles from "./UIFoundation.module.css";

/**
 * Renders a viewport-fixed overlay directly under `document.body` wrapped in a
 * `display: contents` `UIFoundation` scope so ancestor stacking or containing
 * blocks (such as `Card`'s `backdrop-filter` or route `transform` transitions)
 * never trap `position: fixed`, while `UIFoundation` rules (`user-select: none`
 * on chrome, text selection preserved inside inputs) remain active and clean up
 * automatically on unmount.
 */
export function renderInPortal(node: ReactNode): ReactNode {
  if (typeof document === "undefined") return node;
  return createPortal(
    createElement(
      "div",
      {
        className: foundationStyles["ui-foundation"],
        style: { display: "contents" },
      },
      node,
    ),
    document.body,
  );
}
