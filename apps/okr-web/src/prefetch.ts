import { prefetchDocuments } from "./documents";
import type { Locale } from "./i18n";

/**
 * Imports the views behind `React.lazy` during idle time. Dynamic imports are
 * idempotent, so doing this after first paint removes the later route delay
 * without changing which bundle renders the view. The long-form documents for
 * the active locale are warmed too, so they open offline after the first visit.
 */
export function prefetchLazyViews(locale: Locale): void {
  void import("@ilovecode33/editor-core");
  void import("./components/ObjectiveCard");
  void import("./components/ObjectiveEditor");
  void import("./components/SyncPanel");
  void import("./components/QrCode");
  void import("./components/QrScanner");
  prefetchDocuments(locale);
}
