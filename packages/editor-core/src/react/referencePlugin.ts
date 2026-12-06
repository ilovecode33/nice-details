import { useCallback } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
} from "lexical";
import { defineEditorPlugin } from "../editor/pluginHost";
import type { EditorReference } from "../types";
import {
  $collectReactReferenceNodes,
  $createReactReferenceNode,
  ReactReferenceNode,
} from "./ReferenceNode";

/**
 * React-backed editor plugin registering the atomic inline `ReactReferenceNode`
 * (`DecoratorNode`, `contenteditable="false"`).
 */
export const reactReferencePlugin = defineEditorPlugin({
  name: "react-reference",
  nodes: [ReactReferenceNode],
});

export interface ReferenceActions {
  insertReference: (reference: EditorReference) => void;
  updateReferenceLabels: (resolveLabel: (ref: EditorReference) => string | null) => void;
  focus: () => void;
}

/** Hook for React plugins inside `<RichTextEditor>` to insert or relabel inline references. */
export function useReferenceActions(): ReferenceActions {
  const [editor] = useLexicalComposerContext();

  const insertReference = useCallback(
    (reference: EditorReference) => {
      if (!editor.isEditable()) return;
      editor.update(
        () => {
          const refNode = $createReactReferenceNode(reference);
          const spacer = $createTextNode(" ");
          const selection = $getSelection();

          if ($isRangeSelection(selection)) {
            selection.insertNodes([refNode, spacer]);
            spacer.selectEnd();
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
    },
    [editor],
  );

  const updateReferenceLabels = useCallback(
    (resolveLabel: (ref: EditorReference) => string | null) => {
      editor.update(
        () => {
          for (const node of $collectReactReferenceNodes()) {
            const nextLabel = resolveLabel(node.getReference());
            if (nextLabel !== null && nextLabel !== node.getTextContent()) {
              node.setLabel(nextLabel);
            }
          }
        },
        { discrete: true },
      );
    },
    [editor],
  );

  const focus = useCallback(() => {
    editor.focus();
  }, [editor]);

  return { insertReference, updateReferenceLabels, focus };
}
