import { describe, expect, test } from '@rstest/core';
import type { ToastContext, ToastEvent, ToastPhase } from '@ilovecode33/ui-types';
import { toastMachine } from './feedback';

interface Snapshot {
  state: ToastPhase;
  context: ToastContext;
}

function start(): Snapshot {
  return { state: toastMachine.initial, context: toastMachine.createContext() };
}

function send(snapshot: Snapshot, event: ToastEvent): Snapshot {
  return toastMachine.transition(snapshot.state, snapshot.context, event);
}

describe('toastMachine', () => {
  test('starts hidden with nothing mounted', () => {
    const snapshot = start();
    expect(snapshot.state).toBe('hidden');
    expect(snapshot.context.current).toBeNull();
    expect(snapshot.context.pending).toBeNull();
  });

  test('shows the first message with a fresh identity and revision', () => {
    const shown = send(start(), { type: 'show', message: 'Progress saved', tone: 'success' });

    expect(shown.state).toBe('shown');
    expect(shown.context.current).toMatchObject({
      id: 1,
      message: 'Progress saved',
      tone: 'success',
      count: 1,
    });
    expect(shown.context.revision).toBe(1);
  });

  test('merges an identical message instead of mounting a second toast', () => {
    const first = send(start(), { type: 'show', message: 'Saved' });
    const repeat = send(first, { type: 'show', message: 'Saved' });

    expect(repeat.state).toBe('shown');
    expect(repeat.context.current?.id).toBe(first.context.current?.id);
    expect(repeat.context.current?.count).toBe(2);
    expect(repeat.context.revision).toBe(first.context.revision + 1);
  });

  test('treats the same text in another tone as a different toast', () => {
    const shown = send(start(), { type: 'show', message: 'Saved', tone: 'success' });
    const danger = send(shown, { type: 'show', message: 'Saved', tone: 'danger' });

    expect(danger.state).toBe('leaving');
    expect(danger.context.pending?.tone).toBe('danger');
  });

  test('keeps the current message readable while it leaves', () => {
    const shown = send(start(), { type: 'show', message: 'Progress saved' });
    const timeout = send(shown, { type: 'timeout' });

    expect(timeout.state).toBe('leaving');
    expect(timeout.context.current?.message).toBe('Progress saved');
    expect(timeout.context.pending).toBeNull();
  });

  test('promotes a pending message after the current toast exited', () => {
    const shown = send(start(), { type: 'show', message: 'Progress saved' });
    const leaving = send(shown, { type: 'show', message: 'Objective saved' });
    const exited = send(leaving, { type: 'exited' });

    expect(leaving.state).toBe('leaving');
    expect(leaving.context.current?.message).toBe('Progress saved');

    expect(exited.state).toBe('shown');
    expect(exited.context.current?.message).toBe('Objective saved');
    expect(exited.context.pending).toBeNull();
    expect(exited.context.current?.id).not.toBe(shown.context.current?.id);
  });

  test('returns to hidden when the toast exits without a replacement', () => {
    const leaving = send(send(start(), { type: 'show', message: 'Saved' }), { type: 'dismiss' });
    const exited = send(leaving, { type: 'exited' });

    expect(exited.state).toBe('hidden');
    expect(exited.context.current).toBeNull();
  });

  test('brings a fading toast back when the same message repeats', () => {
    const shown = send(start(), { type: 'show', message: 'Saved' });
    const leaving = send(shown, { type: 'timeout' });
    const repeat = send(leaving, { type: 'show', message: 'Saved' });

    expect(repeat.state).toBe('shown');
    expect(repeat.context.current?.id).toBe(shown.context.current?.id);
    expect(repeat.context.current?.count).toBe(2);
    expect(repeat.context.revision).toBeGreaterThan(leaving.context.revision);
  });

  test('keeps the newest replacement while one is leaving', () => {
    const shown = send(start(), { type: 'show', message: 'Progress saved' });
    const first = send(shown, { type: 'show', message: 'Objective saved' });
    const second = send(first, { type: 'show', message: 'Name saved' });

    expect(second.state).toBe('leaving');
    expect(second.context.pending?.message).toBe('Name saved');
    expect(send(second, { type: 'exited' }).context.current?.message).toBe('Name saved');
  });

  test('counts a queued repeat instead of queueing it twice', () => {
    const shown = send(start(), { type: 'show', message: 'Progress saved' });
    const queued = send(shown, { type: 'show', message: 'Objective saved' });
    const repeated = send(queued, { type: 'show', message: 'Objective saved' });

    expect(repeated.context.pending?.count).toBe(2);
    expect(send(repeated, { type: 'exited' }).context.current?.count).toBe(2);
  });

  test('ignores dismiss while the toast is already leaving', () => {
    const leaving = send(send(start(), { type: 'show', message: 'Saved' }), { type: 'dismiss' });
    const again = send(leaving, { type: 'dismiss' });

    expect(again.state).toBe('leaving');
    expect(again.context).toBe(leaving.context);
  });
});
