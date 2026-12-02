import { createEmptyHistoryState, registerHistory } from "@lexical/history";
import { $generateNodesFromDOM } from "@lexical/html";
import { $createHeadingNode, HeadingNode, registerRichText } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor as createLexicalEditor,
  type LexicalEditor,
  type RangeSelection,
} from "lexical";
import type { EditorController, EditorOptions, HeadingLevel } from "../types";
import { readEditorState, readHeading, readSnapshot } from "./state";

/**
 * Create a Lexical-backed editor mounted on `options.element` and return its
 * controller. `initialHTML` seeds the document (also in readonly mode);
 * `onChange` reports HTML/text snapshots and `onStateChange` reports bold,
 * italic, and heading at the selection. Formatting commands are ignored when
 * readonly; getters read committed state synchronously, and `destroy` removes
 * listeners and detaches the root element.
 */
export function createEditor(options: EditorOptions): EditorController {
  const { element, readonly = false, initialHTML = "", onChange, onStateChange } = options;

  const editor: LexicalEditor = createLexicalEditor({
    namespace: "ilovecode33-editor",
    nodes: [HeadingNode],
    onError: (error) => {
      throw error;
    },
  });

  element.setAttribute("role", "textbox");
  element.setAttribute("aria-multiline", "true");
  if (readonly) element.setAttribute("aria-readonly", "true");

  editor.setRootElement(element);
  editor.setEditable(!readonly);

  const unregister = [
    registerRichText(editor),
    registerHistory(editor, createEmptyHistoryState(), 300),
    editor.registerUpdateListener(({ editorState }) => {
      onChange?.(readSnapshot(editor, editorState));
      onStateChange?.(readEditorState(editorState));
    }),
  ];

  function updateSelection(fn: (selection: RangeSelection) => void): void {
    if (readonly) return;
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) fn(selection);
    });
  }

  function setHTML(html: string): void {
    const dom = new DOMParser().parseFromString(html, "text/html");
    // Discrete commit: getHTML()/getText() must see the new state immediately,
    // including during creation when initialHTML is passed in.
    editor.update(
      () => {
        const nodes = $generateNodesFromDOM(editor, dom);
        const root = $getRoot();
        root.clear();
        root.append(...(nodes.length > 0 ? nodes : [$createParagraphNode()]));
      },
      { discrete: true },
    );
  }

  if (initialHTML) setHTML(initialHTML);

  return {
    bold: () => updateSelection((selection) => selection.formatText("bold")),
    italic: () => updateSelection((selection) => selection.formatText("italic")),
    setHeading: (level: HeadingLevel) =>
      updateSelection((selection) => {
        if (readHeading(selection) === level) {
          $setBlocksType(selection, () => $createParagraphNode());
        } else {
          $setBlocksType(selection, () => $createHeadingNode(`h${level}`));
        }
      }),
    getHTML: () => readSnapshot(editor, editor.getEditorState()).html,
    setHTML,
    getText: () => readSnapshot(editor, editor.getEditorState()).text,
    getState: () => readEditorState(editor.getEditorState()),
    isReadonly: () => readonly,
    focus: () => editor.focus(),
    destroy: () => {
      for (const unregisterFn of unregister) unregisterFn();
      editor.setRootElement(null);
    },
  };
}
