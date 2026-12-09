import type { ActionItem } from "@ilovecode33/ui-types";
import sheetClasses from "./Sheet.module.css";
import styles from "./ActionSheet.module.css";
import { sheetSemantics } from "@ilovecode33/ui-core";

import { useEscape } from "../hooks/useEscape";
import { useModalExitPhase } from "../hooks/sheet/useModalExitPhase";
import { renderInPortal } from "./renderInPortal";

/**
 * Renders a bottom sheet of actions with a separate cancel button.
 * Controlled by `open`; Escape, scrim click, cancel, and action selection all close
 * it (the action's `onSelect` runs before `onClose`). Destructive actions are styled
 * distinctly. Labels come from props, with `cancelLabel` defaulting to "Cancel".
 */

export function ActionSheet({
  open,
  onClose,
  title,
  actions,
  cancelLabel = "Cancel",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  actions: ActionItem[];
  cancelLabel?: string;
}) {
  useEscape(open, onClose);
  const { mounted, closing, onPanelTransitionEnd } = useModalExitPhase(open);
  if (!mounted) return null;
  const semantics = sheetSemantics({ presented: open }, title);
  return renderInPortal(
    <div
      className={sheetClasses["ui-sheet"]}
      data-phase={closing ? "closing" : undefined}
      role={semantics.role}
      aria-modal={semantics.modal}
      aria-label={semantics.label}
    >
      <div className={sheetClasses["ui-sheet__scrim"]} onClick={onClose} />
      <div className={sheetClasses["ui-sheet__panel"]} onTransitionEnd={onPanelTransitionEnd}>
        <div className={sheetClasses["ui-sheet__grabber"]} aria-hidden="true" />
        <header className={sheetClasses["ui-sheet__head"]}>
          <h2>{title}</h2>
        </header>
        <div className={styles["ui-actionsheet__list"]}>
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={[
                styles["ui-actionsheet__action"],
                styles[action.destructive ? "is-destructive" : ""] || "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => {
                action.onSelect();
                onClose();
              }}
            >
              {action.label}
            </button>
          ))}
          <button type="button" className={styles["ui-actionsheet__cancel"]} onClick={onClose}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
  );
}
