import type { PreloadTarget } from "@ilovecode33/app-updates";
import { prefetchDocuments } from "./documents";
import type { Locale } from "./i18n";
import { LAZY_VIEW_TARGETS } from "./lazyViews";
import { prefetchDocumentQueries } from "./useDocument";

/**
 * Ordered list of lazy chunks and cached queries to warm during browser idle
 * slices so subpages, sheets, and documents open without a loading flash.
 */
export function getIdlePreloadTargets(locale: Locale): readonly PreloadTarget[] {
  return [
    ...LAZY_VIEW_TARGETS,
    () => import("@ilovecode33/editor-core"),
    () => import("@ilovecode33/editor-core/react"),
    () => prefetchDocuments(locale),
    () => prefetchDocumentQueries(locale),
  ];
}

/** Eagerly warms every lazy view and locale document query in parallel. */
export function prefetchLazyViews(locale: Locale): Promise<void> {
  return Promise.allSettled(
    getIdlePreloadTargets(locale).map((target) =>
      typeof target === "function" ? target() : target.preload(),
    ),
  ).then(() => undefined);
}
