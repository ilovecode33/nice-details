export type HeadingLevel = 1 | 2 | 3;

export interface EditorSnapshot {
  html: string;
  text: string;
}

export interface EditorState {
  bold: boolean;
  italic: boolean;
  heading: HeadingLevel | null;
}

/** Domain-agnostic inline entity reference stored by `referencePlugin`. */
export interface EditorReference {
  kind: string;
  id: string;
  label: string;
}

/** Opaque handle for an editor extension registered via `EditorOptions.plugins`. */
export interface EditorPlugin {
  readonly name: string;
}

export interface EditorOptions {
  element: HTMLElement;
  /** Readonly mode: the user cannot edit; the host supplies the content */
  readonly?: boolean;
  /** Initial HTML content, commonly used in readonly mode */
  initialHTML?: string;
  /** Optional editor plugins (e.g. `referencePlugin`) enabled for this instance. */
  plugins?: ReadonlyArray<EditorPlugin>;
  onChange?: (snapshot: EditorSnapshot) => void;
  onStateChange?: (state: EditorState) => void;
}

export interface EditorController {
  bold(): void;
  italic(): void;
  setHeading(level: HeadingLevel): void;
  getHTML(): string;
  /** Written by the host; still available in readonly mode to load content */
  setHTML(html: string): void;
  getText(): string;
  /** Replace the document with plain text (split into paragraphs by newline). */
  setText(text: string): void;
  getState(): EditorState;
  isReadonly(): boolean;
  focus(): void;
  destroy(): void;
}
