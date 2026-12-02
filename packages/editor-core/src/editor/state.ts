import { $generateHtmlFromNodes } from "@lexical/html";
import { $isHeadingNode } from "@lexical/rich-text";
import {
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
} from "lexical";
import type { EditorSnapshot, EditorState as PublicEditorState, HeadingLevel } from "../types";

/** Convert an `h1`/`h2`/`h3` tag to its numeric level; null for other tags. */
export const headingLevelFromTag = (tag: string): HeadingLevel | null =>
  tag === "h1" || tag === "h2" || tag === "h3" ? (Number(tag[1]) as HeadingLevel) : null;

/**
 * Resolve the enclosing heading level for a range selection by walking from the
 * anchor node through its ancestors. The walk stops at the first paragraph,
 * returning null for plain text or when no heading encloses the selection.
 */
export function readHeading(selection: RangeSelection): HeadingLevel | null {
  const anchor = selection.anchor.getNode();
  let node: LexicalNode | null =
    $isParagraphNode(anchor) || $isHeadingNode(anchor) ? anchor : anchor.getParent();

  while (node) {
    if ($isHeadingNode(node)) return headingLevelFromTag(node.getTag());
    if ($isParagraphNode(node)) return null;
    node = node.getParent();
  }
  return null;
}

/**
 * Read `{ html, text }` from an editor state inside `editorState.read`; HTML is
 * generated from nodes and text from the root.
 */
export function readSnapshot(editor: LexicalEditor, editorState: EditorState): EditorSnapshot {
  return editorState.read(() => ({
    html: $generateHtmlFromNodes(editor, null),
    text: $getRoot().getTextContent(),
  }));
}

/**
 * Read selection formatting inside `editorState.read` and return
 * `{ bold, italic, heading }`. A non-range selection yields the false/null defaults.
 */
export function readEditorState(editorState: EditorState): PublicEditorState {
  return editorState.read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) {
      return { bold: false, italic: false, heading: null };
    }
    return {
      bold: selection.hasFormat("bold"),
      italic: selection.hasFormat("italic"),
      heading: readHeading(selection),
    };
  });
}
