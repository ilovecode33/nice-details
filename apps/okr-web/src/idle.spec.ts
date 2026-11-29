import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { runWhenIdle } from './idle';

afterEach(() => {
  rs.unstubAllGlobals();
  rs.useRealTimers();
});

describe('runWhenIdle', () => {
  test('uses requestIdleCallback when the browser provides it', () => {
    const task = rs.fn();
    const callback = rs.fn(() => 7);
    const cancel = rs.fn();
    rs.stubGlobal('requestIdleCallback', callback);
    rs.stubGlobal('cancelIdleCallback', cancel);

    const stop = runWhenIdle(task, 500);
    expect(callback).toHaveBeenCalledWith(task, { timeout: 500 });

    stop();
    expect(cancel).toHaveBeenCalledWith(callback.mock.results[0]?.value);
    expect(task).not.toHaveBeenCalled();
  });

  test('falls back to a timeout and can be cancelled', () => {
    rs.useFakeTimers();
    const task = rs.fn();
    rs.stubGlobal('requestIdleCallback', undefined);

    const stop = runWhenIdle(task, 100);
    rs.advanceTimersByTime(99);
    expect(task).not.toHaveBeenCalled();
    rs.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);

    const another = rs.fn();
    const cancel = runWhenIdle(another, 100);
    cancel();
    rs.advanceTimersByTime(200);
    expect(another).not.toHaveBeenCalled();
  });
});
