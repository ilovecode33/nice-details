import { describe, expect, test } from '@rstest/core';
import { LOCALES } from '../i18n';
import { loadDocument, prefetchDocuments } from './index';
import type { DocumentKind } from './index';

const KINDS: DocumentKind[] = ['privacy', 'help', 'openSource'];
const MARKERS: Record<DocumentKind, string> = {
  privacy: 'github.com/ilovecode33/nice-details',
  help: 'OKR',
  openSource: 'MIT',
};

describe('loadDocument', () => {
  test('loads every document in every locale', async () => {
    for (const locale of LOCALES) {
      for (const kind of KINDS) {
        const html = await loadDocument(kind, locale);
        expect(html.length).toBeGreaterThan(100);
        expect(html).toContain(MARKERS[kind]);
        expect(html.startsWith('<p>')).toBe(true);
      }
    }
  });

  test('each locale has its own copy', async () => {
    const translations = await Promise.all(
      LOCALES.map((locale) => loadDocument('privacy', locale)),
    );
    expect(new Set(translations).size).toBe(LOCALES.length);
  });

  test('rejects a locale without a document', async () => {
    await expect(
      loadDocument('privacy', 'fr' as (typeof LOCALES)[number]),
    ).rejects.toThrow();
  });
});

describe('prefetchDocuments', () => {
  test('warms every document for the given locale', async () => {
    for (const locale of LOCALES) {
      expect(() => prefetchDocuments(locale)).not.toThrow();
    }
    await expect(loadDocument('help', 'de')).resolves.toContain('OKR');
  });
});
