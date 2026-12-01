import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { SURFACES } from '@ilovecode33/ui-tokens';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  applyThemeChrome,
  createBootLoader,
  themeBootstrapScript,
} from './index';

const meta = (name: string) =>
  document
    .querySelector(`meta[name="${name}"]`)
    ?.getAttribute('content') ?? null;

/** Runs the generated inline script the way a browser would, before React. */
function runBootstrap(script: string) {
  // eslint-disable-next-line no-new-func
  new Function(script)();
}

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.style.removeProperty('background-color');
  document.head.innerHTML = '';
  localStorage.clear();
  rs.unstubAllGlobals();
});

describe('themeBootstrapScript', () => {
  test('mentions the shared storage key and both surface backgrounds', () => {
    const script = themeBootstrapScript();
    expect(script).toContain(JSON.stringify(THEME_STORAGE_KEY));
    expect(script).toContain(JSON.stringify(SURFACES.light.bg));
    expect(script).toContain(JSON.stringify(SURFACES.dark.bg));
    expect(script).toContain('data-theme');
    // No dependencies: it runs before any bundle.
    expect(script).not.toContain('import ');
  });

  test('applies a saved dark theme before the first paint', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
    expect(document.documentElement.style.backgroundColor).toBe(SURFACES.dark.bg);
    expect(meta('theme-color')).toBe(SURFACES.dark.bg);
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('black-translucent');
  });

  test('falls back to system and the OS preference', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    rs.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
    }));
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('system');
    expect(meta('theme-color')).toBe(SURFACES.dark.bg);
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('black-translucent');
  });

  test('keeps the light base when the user chose light', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    rs.stubGlobal('matchMedia', () => ({ matches: true }));
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');
    expect(meta('theme-color')).toBe(SURFACES.light.bg);
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('default');
  });

  test('never throws when storage is blocked', () => {
    const original = localStorage.getItem;
    localStorage.getItem = () => {
      throw new Error('blocked');
    };
    try {
      expect(() => runBootstrap(themeBootstrapScript())).not.toThrow();
      expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('system');
    } finally {
      localStorage.getItem = original;
    }
  });
});

describe('applyThemeChrome', () => {
  test('dark theme paints the dark background and a translucent status bar', () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="none"><meta name="apple-mobile-web-app-status-bar-style" content="default">';
    applyThemeChrome('dark');

    expect(meta('theme-color')).toBe(SURFACES.dark.bg);
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('black-translucent');
    expect(document.documentElement.style.backgroundColor).not.toBe('');
  });

  test('light theme keeps the default status bar', () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="none"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
    applyThemeChrome('light');

    expect(meta('theme-color')).toBe(SURFACES.light.bg);
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('default');
  });
});

describe('createBootLoader', () => {
  test('returns the inline style and the sibling markup', () => {
    const loader = createBootLoader();

    expect(loader.attrs).toEqual({
      id: 'boot-loader',
      role: 'status',
      'aria-label': 'Loading',
    });
    expect(loader.children.match(/ui-boot__dot/g)?.length).toBe(4); // wrapper + 3 dots
    expect(loader.style).toContain('#root:not(:empty) ~ #boot-loader{display:none}');
    expect(loader.style).toContain('@keyframes ui-boot-pulse');
    expect(loader.style).toContain('@media (prefers-reduced-motion: reduce)');
    // Theme colours come from the tokens as var() fallbacks.
    expect(loader.style).toContain(SURFACES.light.textDim);
    expect(loader.style).toContain(SURFACES.dark.textDim);
    expect(loader.style).toContain("[data-theme='dark']");
    expect(loader.style).toContain("[data-theme='system']");
  });

  test('accepts a custom id and label', () => {
    const loader = createBootLoader({ id: 'boot', label: 'Wird geladen' });
    expect(loader.attrs).toMatchObject({ id: 'boot', 'aria-label': 'Wird geladen' });
    expect(loader.style).toContain('#root:not(:empty) ~ #boot{display:none}');
  });
});
