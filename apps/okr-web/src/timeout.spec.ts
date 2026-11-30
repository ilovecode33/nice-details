import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { withTimeout } from './timeout';

afterEach(() => {
  rs.useRealTimers();
});

describe('withTimeout', () => {
  test('resolves with the value when the work finishes in time', async () => {
    rs.useFakeTimers();
    const result = withTimeout(Promise.resolve('ok'), 1000, 'slow');
    await expect(result).resolves.toBe('ok');
  });

  test('rejects with the message when the work stalls', async () => {
    rs.useFakeTimers();
    const pending = withTimeout(new Promise(() => {}), 1000, 'The database took too long to open.');
    const assertion = expect(pending).rejects.toThrow('took too long');
    rs.advanceTimersByTime(1000);
    await assertion;
  });

  test('passes the original rejection through', async () => {
    rs.useFakeTimers();
    const result = withTimeout(Promise.reject(new Error('boom')), 1000, 'slow');
    await expect(result).rejects.toThrow('boom');
  });
});
