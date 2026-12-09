import { lazyWithPreload, type PreloadTarget } from "@ilovecode33/app-updates";

export const ObjectiveCard = lazyWithPreload(
  () => import("./components/ObjectiveCard"),
  (module) => module.ObjectiveCard,
);

export const JournalView = lazyWithPreload(
  () => import("./components/journal/JournalView"),
  (module) => module.JournalView,
);

export const JournalEditorView = lazyWithPreload(
  () => import("./components/journal/JournalEditorView"),
  (module) => module.JournalEditorView,
);

export const ObjectiveEditor = lazyWithPreload(
  () => import("./components/ObjectiveEditor"),
  (module) => module.ObjectiveEditor,
);

export const QuickSearchSheet = lazyWithPreload(
  () => import("./components/QuickSearchSheet"),
  (module) => module.QuickSearchSheet,
);

export const QuarterReviewSheet = lazyWithPreload(
  () => import("./components/QuarterReviewSheet"),
  (module) => module.QuarterReviewSheet,
);

export const SmartImportSheet = lazyWithPreload(
  () => import("./components/SmartImportSheet"),
  (module) => module.SmartImportSheet,
);

export const AiExportSheet = lazyWithPreload(
  () => import("./components/AiExportSheet"),
  (module) => module.AiExportSheet,
);

export const SyncPanel = lazyWithPreload(
  () => import("./components/SyncPanel"),
  (module) => module.SyncPanel,
);

export const QrCode = lazyWithPreload(
  () => import("./components/QrCode"),
  (module) => module.QrCode,
);

export const QrScanner = lazyWithPreload(
  () => import("./components/QrScanner"),
  (module) => module.QrScanner,
);

/** Ordered from most likely next view to specialized overlays for idle preloading. */
export const LAZY_VIEW_TARGETS: readonly PreloadTarget[] = [
  ObjectiveCard,
  JournalView,
  JournalEditorView,
  ObjectiveEditor,
  QuickSearchSheet,
  QuarterReviewSheet,
  SmartImportSheet,
  AiExportSheet,
  SyncPanel,
  QrCode,
  QrScanner,
];
