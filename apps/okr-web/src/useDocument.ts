import { useCallback, useEffect, useState } from 'react';
import { loadDocument, type DocumentKind } from './documents';
import { useOkrI18n, type Locale } from './i18n';

export interface DocumentState {
  /** Localized HTML, or `null` while the chunk is loading. */
  text: string | null;
  failed: boolean;
  reload: () => void;
}

interface Loaded {
  kind: DocumentKind;
  locale: Locale;
  text: string;
}

/** Loads one localized long-form document on demand and retries when asked. */
export function useDocument(kind: DocumentKind): DocumentState {
  const { locale } = useOkrI18n();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    loadDocument(kind, locale)
      .then((text) => {
        if (!cancelled) setLoaded({ kind, locale, text });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, kind, locale]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const text =
    loaded && loaded.kind === kind && loaded.locale === locale
      ? loaded.text
      : null;
  return { text, failed, reload };
}
