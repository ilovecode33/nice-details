import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';
import { useToast } from './useToast';

afterEach(() => {
  rs.useRealTimers();
});

describe('useToast', () => {
  test('shows a message and hides it after the duration', () => {
    rs.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    expect(result.current.visible).toBe(false);
    expect(result.current.message).toBe('');

    act(() => result.current.show('Progress saved'));
    expect(result.current.visible).toBe(true);
    expect(result.current.message).toBe('Progress saved');

    act(() => rs.advanceTimersByTime(999));
    expect(result.current.visible).toBe(true);

    act(() => rs.advanceTimersByTime(1));
    expect(result.current.visible).toBe(false);
  });

  test('restarts the timer when the same message is shown again', () => {
    rs.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show('Objective saved'));
    act(() => rs.advanceTimersByTime(800));
    act(() => result.current.show('Objective saved'));
    act(() => rs.advanceTimersByTime(800));

    expect(result.current.visible).toBe(true);

    act(() => rs.advanceTimersByTime(200));
    expect(result.current.visible).toBe(false);
  });

  test('dismiss hides the message immediately', () => {
    rs.useFakeTimers();
    const { result } = renderHook(() => useToast(1000));

    act(() => result.current.show('Name saved'));
    act(() => result.current.dismiss());

    expect(result.current.visible).toBe(false);
    expect(result.current.message).toBe('');
  });
});
