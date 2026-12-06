import type { ReactNode } from "react";
import type { EditorPlugin } from "@ilovecode33/editor-core";
import type { Objective } from "@ilovecode33/okr-shared";

/**
 * Feature switches controlling which journal editor plugins and toolbar
 * controls are active. Future capabilities (e.g. formatting, checklists) can
 * be added here and toggled independently.
 */
export interface JournalEditorFeatures {
  /** Enables the inline OKR (Objective / Key Result) link insertion plugin. */
  okrLink: boolean;
}

export const DEFAULT_JOURNAL_EDITOR_FEATURES: JournalEditorFeatures = {
  okrLink: true,
};

export interface JournalPluginContext {
  readonly objectives: ReadonlyArray<Objective>;
  readonly readonly: boolean;
  readonly openOverlayId: string | null;
  readonly setOpenOverlayId: (id: string | null) => void;
}

export interface JournalEditorPlugin {
  readonly id: keyof JournalEditorFeatures;
  readonly editorPlugin: EditorPlugin;
  readonly renderToolbarControl: (ctx: JournalPluginContext) => ReactNode;
  readonly renderOverlay?: (ctx: JournalPluginContext) => ReactNode;
  readonly renderEffect?: (ctx: JournalPluginContext) => ReactNode;
}
