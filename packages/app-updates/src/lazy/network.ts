interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Returns `true` when the browser signals Data Saver mode or a very slow
 * cellular link (`slow-2g` / `2g`), where speculative idle downloads should wait
 * for explicit user navigation instead.
 */
export function shouldDeferIdlePreload(): boolean {
  if (typeof navigator === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!connection) return false;
  if (connection.saveData) return true;
  return connection.effectiveType === "slow-2g" || connection.effectiveType === "2g";
}
