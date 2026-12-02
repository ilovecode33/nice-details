import type { Locale } from "../i18n";

/** Long-form documents that load on demand instead of shipping with the app copy. */
export type DocumentKind = "privacy" | "help" | "openSource";

type Loader = () => Promise<{ default: string }>;

/** One lazy chunk per document and locale, so only the opened page is fetched. */
const LOADERS: Record<DocumentKind, Record<Locale, Loader>> = {
  privacy: {
    en: () => import(/* webpackChunkName: "document-en-privacy" */ "./en/privacy"),
    "zh-TW": () => import(/* webpackChunkName: "document-zh-tw-privacy" */ "./zh-TW/privacy"),
    de: () => import(/* webpackChunkName: "document-de-privacy" */ "./de/privacy"),
  },
  help: {
    en: () => import(/* webpackChunkName: "document-en-help" */ "./en/help"),
    "zh-TW": () => import(/* webpackChunkName: "document-zh-tw-help" */ "./zh-TW/help"),
    de: () => import(/* webpackChunkName: "document-de-help" */ "./de/help"),
  },
  openSource: {
    en: () => import(/* webpackChunkName: "document-en-open-source" */ "./en/open-source"),
    "zh-TW": () =>
      import(/* webpackChunkName: "document-zh-tw-open-source" */ "./zh-TW/open-source"),
    de: () => import(/* webpackChunkName: "document-de-open-source" */ "./de/open-source"),
  },
};

/** Loads one localized document. */
export async function loadDocument(kind: DocumentKind, locale: Locale): Promise<string> {
  const module = await LOADERS[kind][locale]();
  return module.default;
}

/**
 * Warms every document for one locale during idle time, so the pages also open
 * offline after the first visit.
 */
export function prefetchDocuments(locale: Locale): Promise<void> {
  return Promise.all(
    (Object.keys(LOADERS) as DocumentKind[]).map((kind) =>
      LOADERS[kind][locale]().catch(() => undefined),
    ),
  ).then(() => undefined);
}
