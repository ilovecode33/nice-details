import { describe, expect, test } from '@rstest/core';
import {
  ONBOARDING_VERSION,
  PRIVACY_POLICY_VERSION,
  acceptPrivacy,
  needsWelcome,
  parseOnboarding,
} from './onboarding';

const accepted = acceptPrivacy(PRIVACY_POLICY_VERSION, new Date('2026-11-29T00:00:00.000Z'));

describe('parseOnboarding', () => {
  test('missing record is a safe fallback', () => {
    expect(parseOnboarding(undefined)).toEqual({ status: 'none' });
    expect(parseOnboarding(null)).toEqual({ status: 'none' });
  });

  test('reads a valid current record', () => {
    expect(parseOnboarding(accepted)).toEqual({ status: 'ok', value: accepted });
  });

  test('unreadable values map to none, never throw', () => {
    expect(parseOnboarding('nope')).toEqual({ status: 'none' });
    expect(parseOnboarding(42)).toEqual({ status: 'none' });
    expect(parseOnboarding({})).toEqual({ status: 'none' });
    expect(parseOnboarding({ version: 1 })).toEqual({ status: 'none' });
    expect(
      parseOnboarding({ version: 1, privacyAcceptedAt: 'x', privacyVersion: '1' }),
    ).toEqual({ status: 'none' });
    expect(parseOnboarding([])).toEqual({ status: 'none' });
  });

  test('a newer version is refused, not rewritten', () => {
    expect(parseOnboarding({ ...accepted, version: ONBOARDING_VERSION + 1 })).toEqual({
      status: 'newer',
      version: ONBOARDING_VERSION + 1,
    });
  });
});

describe('needsWelcome', () => {
  test('shows welcome when there is no usable acceptance', () => {
    expect(needsWelcome({ status: 'none' })).toBe(true);
  });

  test('hides welcome after accepting the current policy version', () => {
    expect(needsWelcome(parseOnboarding(accepted))).toBe(false);
  });

  test('re-prompts when the policy version advanced', () => {
    const old = { ...accepted, privacyVersion: PRIVACY_POLICY_VERSION };
    expect(needsWelcome({ status: 'ok', value: old }, PRIVACY_POLICY_VERSION + 1)).toBe(true);
  });

  test('does not block on a record from a newer app version', () => {
    expect(needsWelcome({ status: 'newer', version: 99 })).toBe(false);
  });
});

describe('acceptPrivacy', () => {
  test('records an explicit timestamp and policy version', () => {
    const at = new Date('2026-11-29T12:00:00.000Z');
    expect(acceptPrivacy(2, at)).toEqual({
      version: ONBOARDING_VERSION,
      privacyAcceptedAt: '2026-11-29T12:00:00.000Z',
      privacyVersion: 2,
    });
  });
});
