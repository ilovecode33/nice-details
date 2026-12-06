import { createEmptyHistoryState, registerHistory } from "@lexical/history";
import { $generateNodesFromDOM } from "@lexical/html";
import { $createHeadingNode, HeadingNode, registerRichText } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor as createLexicalEditor,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
} from "lexical";
import type { EditorController, EditorOptions, HeadingLevel } from "../types";
import {
  bindControllerEditor,
  getPluginSpec,
  unbindControllerEditor,
  type EditorPluginSpec,
} from "./pluginHost";
import { readEditorState, readHeading, readSnapshot } from "./state";

/**
 * Create a Lexical-backed editor mounted on `options.element` and return its
 * controller. `initialHTML` seeds the document (also in readonly mode);
 * `plugins` registers optional extensions (such as `referencePlugin`);
 * `onChange` reports HTML/text snapshots and `onStateChange` reports bold,
 * italic, and heading at the selection. Formatting commands are ignored when
 * readonly; getters read committed state synchronously, and `destroy` removes
 * listeners and detaches the root element.
 */
export function createEditor(options: EditorOptions): EditorController {
  const {
    element,
    readonly = false,
    initialHTML = "",
    plugins = [],
    onChange,
    onStateChange,
  } = options;

  const pluginSpecs: EditorPluginSpec[] = [];
  const nodeSet = new Set<Klass<LexicalNode>>([HeadingNode]);
  for (const plugin of plugins) {
    const spec = getPluginSpec(plugin);
    if (!spec) continue;
    pluginSpecs.push(spec);
    for (const node of spec.nodes ?? []) nodeSet.add(node);
  }

  const editor: LexicalEditor = createLexicalEditor({
    namespace: "ilovecode33-editor",
    nodes: Array.from(nodeSet),
    onError: (error) => {
      throw error;
    },
  });

  element.setAttribute("role", "textbox");
  element.setAttribute("aria-multiline", "true");
  element.contentEditable = readonly ? "false" : "true";
  if (readonly) element.setAttribute("aria-readonly", "true");
  else element.removeAttribute("aria-readonly");

  editor.setRootElement(element);
  editor.setEditable(!readonly);

  const unregister: Array<() => void> = [
    registerRichText(editor),
    registerHistory(editor, createEmptyHistoryState(), 300),
    editor.registerUpdateListener(({ editorState }) => {
      onChange?.(readSnapshot(editor, editorState));
      onStateChange?.(readEditorState(editorState));
    }),
  ];

  for (const spec of pluginSpecs) {
    const cleanup = spec.setup?.(editor);
    if (cleanup) unregister.push(cleanup);
  }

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

  function setText(text: string): void {
    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        const lines = text.split(/\r?\n/);
        for (const line of lines) {
          const paragraph = $createParagraphNode();
          if (line.length > 0) paragraph.append($createTextNode(line));
          root.append(paragraph);
        }
      },
      { discrete: true },
    );
  }

  const controller: EditorController = {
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
    setText,
    getState: () => readEditorState(editor.getEditorState()),
    isReadonly: () => readonly,
    focus: () => editor.focus(),
    destroy: () => {
      unbindControllerEditor(controller);
      for (const unregisterFn of unregister) unregisterFn();
      editor.setRootElement(null);
      element.removeAttribute("contenteditable");
    },
  };

  bindControllerEditor(controller, editor);
  if (initialHTML) setHTML(initialHTML);
  return controller;
}
