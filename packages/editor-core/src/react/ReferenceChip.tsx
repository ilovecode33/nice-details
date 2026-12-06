import { useCallback, useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import {
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  type NodeKey,
} from "lexical";

export interface ReferenceChipProps {
  nodeKey: NodeKey;
  kind: string;
  id: string;
  label: string;
}

/**
 * Atomic inline chip rendered by `ReactReferenceNode`.
 * Because it sits inside a `contenteditable="false"` `DecoratorNode`, the text
 * caret can never enter it; clicking selects the whole node and Backspace /
 * Delete removes it in one keystroke.
 */
export function ReferenceChip({ nodeKey, kind, id, label }: ReferenceChipProps) {
  const [editor] = useLexicalComposerContext();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);

  const handleDelete = useCallback(
    (event: KeyboardEvent) => {
      if (!isSelected) return false;
      const selection = $getSelection();
      if (!$isNodeSelection(selection)) return false;
      event.preventDefault();
      const node = $getNodeByKey(nodeKey);
      if (node) node.remove();
      return true;
    },
    [isSelected, nodeKey],
  );

  useEffect(() => {
    const unregisterDelete = editor.registerCommand(
      KEY_DELETE_COMMAND,
      handleDelete,
      COMMAND_PRIORITY_LOW,
    );
    const unregisterBackspace = editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      handleDelete,
      COMMAND_PRIORITY_LOW,
    );
    return () => {
      unregisterDelete();
      unregisterBackspace();
    };
  }, [editor, handleDelete]);

  return (
    <span
      data-editor-ref="true"
      data-ref-kind={kind}
      data-ref-id={id}
      data-selected={isSelected ? "true" : undefined}
      contentEditable={false}
      onClick={(event) => {
        if (!editor.isEditable()) return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.shiftKey) clearSelection();
        setSelected(true);
      }}
    >
      {label}
    </span>
  );
}
