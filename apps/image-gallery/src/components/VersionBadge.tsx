import { useEffect, useState } from "react";
import { DEPLOY_UPDATE_EVENT } from "../utils/autoRefresh";
import styles from "./VersionBadge.module.css";

/**
 * A deliberately discreet build/version marker pinned to the bottom-right.
 * Shown on the display (/show) and the management console so an operator can
 * tell which build is live without it distracting from the photos.
 *
 * The initial value is baked in at build time (see rsbuild.config.ts). When a
 * new deployment is detected we re-read /version.json so the display page —
 * which soft-refreshes and never reloads its JS — still shows the live version.
 */
export function VersionBadge() {
  const [version, setVersion] = useState(__APP_VERSION__);

  useEffect(() => {
    const refresh = () => {
      fetch("/version.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { version?: string } | null) => {
          if (data?.version) setVersion(data.version);
        })
        .catch(() => {
          /* keep the baked value offline */
        });
    };
    window.addEventListener(DEPLOY_UPDATE_EVENT, refresh);
    return () => window.removeEventListener(DEPLOY_UPDATE_EVENT, refresh);
  }, []);

  return (
    <div className={styles["version-badge"]} aria-label={`Build ${version}`}>
      v{version}
    </div>
  );
}
