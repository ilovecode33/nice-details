import styles from "./VersionBadge.module.css";

/**
 * A deliberately discreet marker pinned to the bottom-right, shown on the
 * display (/show) and the management console.
 *
 * It displays this app's build version (`__APP_VERSION__`, baked in at
 * build time by `scripts/resolve-app-version.mjs` — the upcoming release
 * version computed from pending changesets, else `package.json`).
 * Deployment detection for soft-reloads lives in utils/autoRefresh and
 * is unaffected.
 */
export function VersionBadge() {
  const version = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "unknown";
  return (
    <div className={styles["version-badge"]} aria-label={`cat-gallery version ${version}`}>
      v{version}
    </div>
  );
}
