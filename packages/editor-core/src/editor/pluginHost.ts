import type { Klass, LexicalEditor, LexicalNode } from "lexical";
import type { EditorController, EditorPlugin } from "../types";

export interface EditorPluginSpec {
  readonly name: string;
  readonly nodes?: ReadonlyArray<Klass<LexicalNode>>;
  readonly setup?: (editor: LexicalEditor) => void | (() => void);
}

const pluginSpecs = new WeakMap<EditorPlugin, EditorPluginSpec>();
const controllerEditors = new WeakMap<EditorController, LexicalEditor>();

/** Registers an internal Lexical plugin spec and returns an opaque public handle. */
export function defineEditorPlugin(spec: EditorPluginSpec): EditorPlugin {
  const handle: EditorPlugin = Object.freeze({ name: spec.name });
  pluginSpecs.set(handle, spec);
  return handle;
}

/** Resolves the internal Lexical spec for a public plugin handle. */
export function getPluginSpec(plugin: EditorPlugin): EditorPluginSpec | undefined {
  return pluginSpecs.get(plugin);
}

/** Binds a public controller to its underlying LexicalEditor for plugin helpers. */
export function bindControllerEditor(controller: EditorController, editor: LexicalEditor): void {
  controllerEditors.set(controller, editor);
}

/** Removes the controller-to-editor binding when an editor is destroyed. */
export function unbindControllerEditor(controller: EditorController): void {
  controllerEditors.delete(controller);
}

/** Looks up the LexicalEditor for a live controller. */
export function getControllerEditor(controller: EditorController): LexicalEditor | undefined {
  return controllerEditors.get(controller);
}
