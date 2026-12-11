import r2PackageJson from "@ilovecode33/image-gallery-r2/package.json";
import styles from "./VersionBadge.module.css";

/**
 * A deliberately discreet marker pinned to the bottom-right, shown on the
 * display (/show) and the management console.
 *
 * It displays the version of the gallery-viewing SDK
 * (@ilovecode33/image-gallery-r2 — the read-side manifest strategy this app
 * consumes), read from the SDK's own package.json at build time, so the
 * marker always names the SDK build that is live rather than this app's
 * release version. Deployment detection for soft-reloads lives in
 * utils/autoRefresh and is unaffected.
 */
export function VersionBadge() {
  return (
    <div
      className={styles["version-badge"]}
      aria-label={`image-gallery-r2 SDK ${r2PackageJson.version}`}
    >
      SDK v{r2PackageJson.version}
    </div>
  );
}
