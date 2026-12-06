import styles from "./TestEnvBanner.module.css";

export interface TestEnvMeta {
  isDev: boolean;
  mode?: string;
  prNumber?: string;
  branch?: string;
  commit?: string;
  buildTime?: string | null;
}

/**
 * Formats the non-production test overlay label:
 * - PR preview (`prNumber` present): `PR #<n> · <branch> @ <shortHash> · <buildTime>`
 * - Local dev (`isDev`, excluding Vitest): `DEV · <branch> · <buildTime>`
 * - Production: `null` (renders nothing)
 */
export function formatTestEnvLabel(meta: TestEnvMeta): string | null {
  const pr = meta.prNumber?.trim() ?? "";
  const branch = meta.branch?.trim() ?? "";
  const commit = meta.commit?.trim().slice(0, 7) ?? "";
  const time = meta.buildTime?.trim() ?? "";

  if (pr) {
    const ref = branch && commit ? `${branch} @ ${commit}` : branch || commit;
    return [`PR #${pr}`, ref, time].filter(Boolean).join(" · ");
  }

  if (meta.isDev && meta.mode !== "test") {
    return ["DEV", branch, time].filter(Boolean).join(" · ");
  }

  return null;
}

export interface TestEnvBannerProps {
  /** Override build metadata in tests; defaults to `import.meta.env`. */
  meta?: TestEnvMeta;
  /** Formatted build timestamp shown in the badge. */
  buildTime?: string | null;
}

/**
 * Fixed full-screen non-blocking test watermark and compact corner badge shown
 * only in local dev and PR preview builds (never in production).
 */
export function TestEnvBanner({ meta, buildTime }: TestEnvBannerProps) {
  const resolved: TestEnvMeta = meta ?? {
    isDev: Boolean(import.meta.env.DEV),
    mode: import.meta.env.MODE,
    prNumber: import.meta.env.PUBLIC_PR_NUMBER,
    branch: import.meta.env.PUBLIC_BUILD_BRANCH,
    commit: import.meta.env.PUBLIC_BUILD_COMMIT,
    buildTime,
  };

  const label = formatTestEnvLabel(resolved);
  if (!label) return null;

  return (
    <div className={styles.overlay} aria-hidden="true" data-test-env="true">
      <div className={styles.watermarkGrid}>
        <span className={styles.watermark}>{label}</span>
        <span className={styles.watermark}>{label}</span>
        <span className={styles.watermark}>{label}</span>
      </div>
      <div className={styles.pill}>{label}</div>
    </div>
  );
}
