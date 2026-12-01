/** Strict `major.minor.patch` shape accepted from version strings and meta tags. */
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

/** True when `value` is a plain `major.minor.patch` version. */
export function isSemanticVersion(value: string): boolean {
  return VERSION_PATTERN.test(value);
}

/** Returns true when `candidate` is strictly higher than `current` (major.minor.patch). */
export function isNewerVersion(candidate: string, current: string): boolean {
  if (!isSemanticVersion(candidate) || !isSemanticVersion(current)) {
    return false;
  }
  const candidateParts = candidate.split(".").map(Number);
  const currentParts = current.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (candidateParts[index] !== currentParts[index]) {
      return candidateParts[index] > currentParts[index];
    }
  }
  return false;
}
