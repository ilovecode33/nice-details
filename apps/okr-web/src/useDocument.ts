import { useCallback } from "react";
import { loadDocument, type DocumentKind } from "./documents";
import { useOkrI18n, type Locale } from "./i18n";
import { prefetchQuery, useQuery } from "@ilovecode33/query";

export interface DocumentState {
  /** Localized HTML, or `null` while the chunk is loading. */
  text: string | null;
  failed: boolean;
  reload: () => void;
}

const DOCUMENT_KINDS: ReadonlyArray<DocumentKind> = ["privacy", "help", "openSource"];

/** Stable SWR query key for one localized long-form document. */
export function documentQueryKey(locale: Locale, kind: DocumentKind) {
  return ["document", locale, kind] as const;
}

/** Warms the SWR cache for every document in `locale` so pages open without a spinner. */
export function prefetchDocumentQueries(locale: Locale): Promise<void> {
  return Promise.all(
    DOCUMENT_KINDS.map((kind) =>
      prefetchQuery(documentQueryKey(locale, kind), () => loadDocument(kind, locale), {
        staleTime: Infinity,
      }),
    ),
  ).then(() => undefined);
}

/** Loads one localized long-form document via SWR cache and retries when asked. */
export function useDocument(kind: DocumentKind): DocumentState {
  const { locale } = useOkrI18n();
  const { data, error, refetch } = useQuery(
    documentQueryKey(locale, kind),
    () => loadDocument(kind, locale),
    {
      staleTime: Infinity,
      revalidateOnFocus: false,
      revalidateOnMount: false,
    },
  );

  const reload = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    text: data ?? null,
    failed: data === undefined && Boolean(error),
    reload,
  };
}
