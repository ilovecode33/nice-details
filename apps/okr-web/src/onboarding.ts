import { z } from 'zod';

/** Versioned onboarding record, stored under its own key (never blocks data). */
export const ONBOARDING_VERSION = 1;

/** Bump when the privacy policy text changes in a way users must re-accept. */
export const PRIVACY_POLICY_VERSION = 2;

/** What we persist once a user has accepted the current privacy policy. */
export const StoredOnboardingSchema = z.object({
  version: z.literal(ONBOARDING_VERSION),
  /** ISO timestamp of the user's explicit consent. */
  privacyAcceptedAt: z.string(),
  /** Privacy policy version the user accepted. */
  privacyVersion: z.number().int().min(1),
});
export type StoredOnboarding = z.infer<typeof StoredOnboardingSchema>;

/** Discriminated read result; unreadable values never overwrite stored data. */
export type OnboardingRead =
  /** No record yet, or the record is unreadable; a safe fallback. */
  | { status: 'none' }
  /** A valid current-version record. */
  | { status: 'ok'; value: StoredOnboarding }
  /** Written by a newer app version; do not read or rewrite. */
  | { status: 'newer'; version: number };

/** Reads a raw stored value without throwing; corrupt input maps to `none`. */
export function parseOnboarding(raw: unknown): OnboardingRead {
  if (raw === undefined || raw === null) return { status: 'none' };
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const version = (raw as { version?: unknown }).version;
    if (typeof version === 'number' && Number.isInteger(version) && version > ONBOARDING_VERSION) {
      return { status: 'newer', version };
    }
  }
  const parsed = StoredOnboardingSchema.safeParse(raw);
  return parsed.success ? { status: 'ok', value: parsed.data } : { status: 'none' };
}

/**
 * Whether the first-run welcome + privacy acceptance should be shown. A valid
 * acceptance of at least the current policy version hides it; a `newer` record
 * from a future app version is left alone and does not re-prompt.
 */
export function needsWelcome(
  read: OnboardingRead,
  privacyVersion: number = PRIVACY_POLICY_VERSION,
): boolean {
  if (read.status === 'newer') return false;
  if (read.status !== 'ok') return true;
  return read.value.privacyVersion < privacyVersion;
}

/** Builds a fresh accepted record for the current policy version. */
export function acceptPrivacy(
  privacyVersion: number = PRIVACY_POLICY_VERSION,
  at: Date = new Date(),
): StoredOnboarding {
  return {
    version: ONBOARDING_VERSION,
    privacyAcceptedAt: at.toISOString(),
    privacyVersion,
  };
}
