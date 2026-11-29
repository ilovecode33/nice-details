import { describe, expect, test } from '@rstest/core';
import {
  UPDATE_MARKER,
  clearUpdateMarker,
  updateNavigationUrl,
} from './navigation';

describe('updateNavigationUrl', () => {
  test('targets the root with a one-shot marker and keeps the hash', () => {
    expect(
      updateNavigationUrl('https://app.test/okrs?filter=q4#sync=room', 1234),
    ).toBe(`https://app.test/?${UPDATE_MARKER}=1234#sync=room`);
  });

  test('adds the marker next to nothing else', () => {
    expect(updateNavigationUrl('https://app.test/', 7)).toBe(
      `https://app.test/?${UPDATE_MARKER}=7`,
    );
  });
});

describe('clearUpdateMarker', () => {
  const reset = () => window.history.replaceState(null, '', '/');

  test('removes only the update marker and keeps other params and the hash', () => {
    window.history.replaceState(
      null,
      '',
      `/?${UPDATE_MARKER}=1234&lang=de#sync=room`,
    );

    clearUpdateMarker(window);

    expect(window.location.search).toBe('?lang=de');
    expect(window.location.hash).toBe('#sync=room');
    reset();
  });

  test('leaves a URL without the marker untouched', () => {
    window.history.replaceState(null, '', '/?lang=de');

    clearUpdateMarker(window);

    expect(window.location.search).toBe('?lang=de');
    reset();
  });
});
