import { useEffect, useMemo, useRef, type ReactElement, type ReactNode } from "react";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import { LexicalComposer, type InitialConfigType } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { HeadingNode } from "@lexical/rich-text";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type EditorState,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import { getPluginSpec } from "../editor/pluginHost";
import type { EditorPlugin, EditorReference, EditorSnapshot } from "../types";
import { $collectReactReferenceNodes } from "./ReferenceNode";

export interface RichTextEditorSnapshot extends EditorSnapshot {
  references: EditorReference[];
}

export interface RichTextEditorProps {
  /** Initial serialized HTML (takes precedence over `initialText`). */
  initialHTML?: string;
  /** Initial plain text fallback when `initialHTML` is absent. */
  initialText?: string;
  /** Disables editing when true. */
  readonly?: boolean;
  /** Accessible name for the editable surface. */
  label: string;
  /** Optional placeholder element rendered when the editor is empty. */
  placeholder?: ReactElement | null;
  /** Class name applied to the outer container. */
  className?: string;
  /** Class name applied to the relative wrapper around contentEditable and placeholder. */
  surfaceWrapClassName?: string;
  /** Class name applied to the contentEditable surface. */
  surfaceClassName?: string;
  /** Optional `EditorPlugin` descriptors (e.g. `reactReferencePlugin`). */
  plugins?: ReadonlyArray<EditorPlugin>;
  /** Toolbar / overlay React plugins rendered inside `LexicalComposer`. */
  toolbar?: ReactNode;
  /** Additional React plugins mounted inside `LexicalComposer`. */
  children?: ReactNode;
  onChange?: (snapshot: RichTextEditorSnapshot) => void;
}

function readReactSnapshot(editor: LexicalEditor, state: EditorState): RichTextEditorSnapshot {
  return state.read(() => ({
    html: $generateHtmlFromNodes(editor, null),
    text: $getRoot().getTextContent(),
    references: $collectReactReferenceNodes().map((node) => node.getReference()),
  }));
}

function seedEditorState(
  editor: LexicalEditor,
  initialHTML: string | undefined,
  initialText: string | undefined,
): void {
  if (initialHTML) {
    const dom = new DOMParser().parseFromString(initialHTML, "text/html");
    const nodes = $generateNodesFromDOM(editor, dom);
    const root = $getRoot();
    root.clear();
    root.append(...(nodes.length > 0 ? nodes : [$createParagraphNode()]));
    return;
  }

  const root = $getRoot();
  root.clear();
  const lines = (initialText ?? "").split(/\r?\n/);
  for (const line of lines) {
    const paragraph = $createParagraphNode();
    if (line.length > 0) paragraph.append($createTextNode(line));
    root.append(paragraph);
  }
}

function EditableSyncPlugin({ readonly }: { readonly: boolean }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editor.setEditable(!readonly);
  }, [editor, readonly]);
  return null;
}

function InitialEmitPlugin({
  onChange,
}: {
  onChange?: (snapshot: RichTextEditorSnapshot) => void;
}) {
  const [editor] = useLexicalComposerContext();
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.(readReactSnapshot(editor, editor.getEditorState()));
  }, [editor]);

  return null;
}

/**
 * First-class React Lexical editor built on `@lexical/react`, supporting
 * `EditorPlugin` nodes, atomic `DecoratorNode` references, and composable
 * React toolbar/overlay plugins.
 */
export function RichTextEditor({
  initialHTML,
  initialText,
  readonly = false,
  label,
  placeholder = null,
  className,
  surfaceWrapClassName,
  surfaceClassName,
  plugins = [],
  toolbar,
  children,
  onChange,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const initialConfig = useMemo<InitialConfigType>(() => {
    const nodeSet = new Set<Klass<LexicalNode>>([HeadingNode]);
    for (const plugin of plugins) {
      const spec = getPluginSpec(plugin);
      for (const node of spec?.nodes ?? []) nodeSet.add(node);
    }

    return {
      namespace: "ilovecode33-editor-react",
      editable: !readonly,
      nodes: Array.from(nodeSet),
      editorState: (editor) => seedEditorState(editor, initialHTML, initialText),
      onError: (error) => {
        throw error;
      },
    };
    // LexicalComposer reads initialConfig once on mount; callers key the editor to re-seed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div className={className}>
        {toolbar}
        <div className={surfaceWrapClassName}>
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className={surfaceClassName}
                aria-label={label}
                aria-readonly={readonly ? "true" : undefined}
              />
            }
            placeholder={placeholder}
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <HistoryPlugin />
        <EditableSyncPlugin readonly={readonly} />
        <InitialEmitPlugin onChange={onChange} />
        <OnChangePlugin
          ignoreSelectionChange
          onChange={(editorState, editor) => {
            onChangeRef.current?.(readReactSnapshot(editor, editorState));
          }}
        />
        {children}
      </div>
    </LexicalComposer>
  );
}
