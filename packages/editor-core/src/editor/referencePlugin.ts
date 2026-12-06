import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
} from "lexical";
import type { EditorController, EditorReference } from "../types";
import { defineEditorPlugin, getControllerEditor } from "./pluginHost";
import { $collectReferenceNodes, $createReferenceNode, ReferenceNode } from "./referenceNode";

/**
 * Built-in plugin that registers `ReferenceNode` so host apps can insert and
 * serialize domain-agnostic inline reference chips.
 */
export const referencePlugin = defineEditorPlugin({
  name: "reference",
  nodes: [ReferenceNode],
});

/**
 * Inserts an atomic inline reference chip (+ trailing space) at the current
 * selection, or appends it to the last paragraph when no selection is active.
 */
export function insertReference(controller: EditorController, reference: EditorReference): void {
  if (controller.isReadonly()) return;
  const editor = getControllerEditor(controller);
  if (!editor) return;

  editor.update(
    () => {
      const refNode = $createReferenceNode(reference);
      const spacer = $createTextNode(" ");
      const selection = $getSelection();

      if ($isRangeSelection(selection)) {
        selection.insertNodes([refNode, spacer]);
        return;
      }

      const root = $getRoot();
      const lastChild = root.getLastChild();
      const paragraph = $isParagraphNode(lastChild) ? lastChild : $createParagraphNode();
      if (!$isParagraphNode(lastChild)) root.append(paragraph);
      paragraph.append(refNode, spacer);
      spacer.selectEnd();
    },
    { discrete: true },
  );
}

/** Reads every inline reference currently present in the document (in order). */
export function getReferences(controller: EditorController): EditorReference[] {
  const editor = getControllerEditor(controller);
  if (!editor) return [];

  return editor
    .getEditorState()
    .read(() => $collectReferenceNodes().map((node) => node.getReference()));
}

/**
 * Updates displayed labels on inline reference chips in place (e.g. after a
 * linked item is renamed). Returning `null` leaves the existing label intact.
 */
export function updateReferenceLabels(
  controller: EditorController,
  resolveLabel: (reference: EditorReference) => string | null,
): void {
  const editor = getControllerEditor(controller);
  if (!editor) return;

  editor.update(
    () => {
      for (const node of $collectReferenceNodes()) {
        const nextLabel = resolveLabel(node.getReference());
        if (nextLabel !== null && nextLabel !== node.getTextContent()) {
          node.setTextContent(nextLabel);
        }
      }
    },
    { discrete: true },
  );
}
