import { afterEach, describe, expect, test } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SURFACES } from '@ilovecode33/ui-tokens';
import { ThemeProvider } from '../components/ThemeProvider';
import { useTheme } from './useTheme';
import { useThemeChrome } from './useThemeChrome';

const meta = (name: string) =>
  document
    .querySelector(`meta[name="${name}"]`)
    ?.getAttribute('content') ?? null;

afterEach(() => {
  document.head.innerHTML = '';
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('useThemeChrome', () => {
  test('paints the chrome for the active theme and follows switches', async () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="none"><meta name="apple-mobile-web-app-status-bar-style" content="default">';

    function Shell() {
      useThemeChrome();
      const { setTheme } = useTheme();
      return (
        <button type="button" onClick={() => setTheme('dark')}>
          dark
        </button>
      );
    }

    render(
      <ThemeProvider defaultTheme="light">
        <Shell />
      </ThemeProvider>,
    );

    await waitFor(() => expect(meta('theme-color')).toBe(SURFACES.light.bg));
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('default');

    fireEvent.click(screen.getByRole('button', { name: 'dark' }));

    await waitFor(() => expect(meta('theme-color')).toBe(SURFACES.dark.bg));
    expect(meta('apple-mobile-web-app-status-bar-style')).toBe('black-translucent');
    expect(document.documentElement.style.backgroundColor).toBe(SURFACES.dark.bg);
  });
});
