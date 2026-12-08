import { prefetchDocuments } from "./documents";
import type { Locale } from "./i18n";
import { prefetchDocumentQueries } from "./useDocument";

/**
 * Imports the views behind `React.lazy` during idle time and warms the SWR
 * document cache so subpages open immediately without a loading flash.
 */
export function prefetchLazyViews(locale: Locale): Promise<void> {
  return Promise.allSettled([
    import("@ilovecode33/editor-core"),
    import("@ilovecode33/editor-core/react"),
    import("./components/journal/JournalView"),
    import("./components/journal/JournalEditorView"),
    import("./components/ObjectiveCard"),
    import("./components/ObjectiveEditor"),
    import("./components/AiExportSheet"),
    import("./components/SmartImportSheet"),
    import("./components/QuarterReviewSheet"),
    import("./components/QuickSearchSheet"),
    import("./components/SyncPanel"),
    import("./components/QrCode"),
    import("./components/QrScanner"),
    prefetchDocuments(locale),
    prefetchDocumentQueries(locale),
  ]).then(() => undefined);
}
