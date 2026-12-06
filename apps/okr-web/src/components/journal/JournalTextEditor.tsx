import { useMemo, useState } from "react";
import { RichTextEditor } from "@ilovecode33/editor-core/react";
import type { JournalLink, Objective } from "@ilovecode33/okr-shared";
import { linksFromEditorReferences } from "./journalLinks";
import { okrLinkPlugin } from "./plugins/okrLinkPlugin";
import {
  DEFAULT_JOURNAL_EDITOR_FEATURES,
  type JournalEditorFeatures,
  type JournalEditorPlugin,
  type JournalPluginContext,
} from "./plugins/types";
import styles from "./JournalTextEditor.module.css";

const ALL_JOURNAL_PLUGINS: ReadonlyArray<JournalEditorPlugin> = [okrLinkPlugin];

export interface JournalEditorChange {
  html: string;
  text: string;
  links: JournalLink[];
}

export interface JournalTextEditorProps {
  /** Initial serialized HTML (takes precedence over `initialText`). */
  initialHTML?: string;
  /** Initial plain text fallback when `initialHTML` is absent. */
  initialText?: string;
  /** Current objectives used by plugins to resolve and insert O / KR links. */
  objectives: ReadonlyArray<Objective>;
  /** Accessible name for the editable surface. */
  label: string;
  /** Placeholder hint shown when the editor is empty. */
  placeholder?: string;
  /** Disables editing and hides interactive plugin controls when true. */
  readonly?: boolean;
  /** Feature switches controlling which plugins and toolbar controls are active. */
  features?: Partial<JournalEditorFeatures>;
  onChange?: (snapshot: JournalEditorChange) => void;
}

/**
 * Journal editor built on `@ilovecode33/editor-core/react` (`@lexical/react`),
 * mounting only the plugins enabled in `features` and rendering their toolbar
 * controls and overlays inside `LexicalComposer`.
 */
export function JournalTextEditor({
  initialHTML,
  initialText,
  objectives,
  label,
  placeholder,
  readonly = false,
  features,
  onChange,
}: JournalTextEditorProps) {
  const [openOverlayId, setOpenOverlayId] = useState<string | null>(null);

  const resolvedFeatures: JournalEditorFeatures = useMemo(
    () => ({ ...DEFAULT_JOURNAL_EDITOR_FEATURES, ...features }),
    [features],
  );

  const activePlugins = useMemo(
    () => ALL_JOURNAL_PLUGINS.filter((plugin) => resolvedFeatures[plugin.id]),
    [resolvedFeatures],
  );

  const pluginContext: JournalPluginContext = {
    objectives,
    readonly,
    openOverlayId,
    setOpenOverlayId,
  };

  const showToolbar = !readonly && activePlugins.length > 0;

  return (
    <RichTextEditor
      initialHTML={initialHTML}
      initialText={initialText}
      readonly={readonly}
      label={label}
      className={styles.root}
      surfaceWrapClassName={styles.surfaceWrap}
      surfaceClassName={readonly ? `${styles.surface} ${styles.readonly}` : styles.surface}
      placeholder={
        placeholder ? (
          <span className={styles.placeholder} aria-hidden="true">
            {placeholder}
          </span>
        ) : null
      }
      plugins={activePlugins.map((plugin) => plugin.editorPlugin)}
      toolbar={
        showToolbar ? (
          <div className={styles.toolbar} role="toolbar" aria-label={label}>
            {activePlugins.map((plugin) => plugin.renderToolbarControl(pluginContext))}
          </div>
        ) : null
      }
      onChange={({ html, text, references }) => {
        onChange?.({
          html,
          text,
          links: linksFromEditorReferences(references),
        });
      }}
    >
      {activePlugins.map((plugin) => plugin.renderEffect?.(pluginContext))}
      {!readonly && activePlugins.map((plugin) => plugin.renderOverlay?.(pluginContext))}
    </RichTextEditor>
  );
}
