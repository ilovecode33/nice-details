import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useGallery } from "../context/GalleryContext";
import { useRoom } from "../context/RoomContext";
import { useI18n } from "../i18n/I18nContext";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { VersionBadge } from "../components/VersionBadge";
import {
  Button,
  Link,
  Row,
  Segmented,
  Stack,
  Stat,
  StatusStat,
  ThemeSwitcher,
  AccentSwitcher,
} from "../ui";
import styles from "./DashboardLayout.module.css";

/** Shared console layout: topbar with room status + nav links to sub-pages. */
export function DashboardLayout() {
  const { images, jobs, config, avgDurationMs, sessionDone, sessionFailed, resetSessionStats } =
    useGallery();
  const { connected, state } = useRoom();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const pending = jobs.filter((j) => j.status === "pending").length;
  const processing = jobs.filter((j) => j.status === "processing").length;
  const active = pending + processing;
  const done = sessionDone;
  const failed = sessionFailed;
  const perJobMs = avgDurationMs > 0 ? avgDurationMs : 500;
  const etaSec = Math.ceil((active * perJobMs) / 1000);
  const showSummary = active > 0 || done > 0 || failed > 0;

  return (
    <div className={styles["dashboard-root"]}>
      <Stack gap="lg">
        <header data-ui="console-topbar">
          <div data-ui="console-topbar__intro">
            <h1>{t("console.title")}</h1>
            <p>{t("console.subtitle")}</p>
          </div>

          <div data-ui="console-topbar__stats">
            <Stat label={t("console.displays")} value={state.showers} />
            <Stat label={t("console.consoles")} value={state.controllers} />
            <Stat label={t("console.photos")} value={images.length} />
          </div>

          <div data-ui="console-topbar__status">
            <span data-ui={connected ? "status-pill is-live" : "status-pill"}>
              <span data-ui="status-pill__dot" />
              {connected ? t("console.connected") : t("console.connecting")}
            </span>
          </div>

          <nav data-ui="console-topbar__nav" aria-label="Quick navigation">
            <Link href="/show" target="_blank" rel="noreferrer">
              {t("console.openDisplay")}
            </Link>
            <LanguageSwitcher />
            <AccentSwitcher />
            <ThemeSwitcher />
          </nav>
        </header>

        <Segmented
          label="Console section"
          value={location.pathname.startsWith("/control/photos") ? "photos" : "wall"}
          onChange={(v) => navigate(v === "photos" ? "/control/photos" : "/control/wall")}
          options={[
            { value: "wall", label: t("console.tabWall") },
            { value: "photos", label: t("console.tabPhotos") },
          ]}
        />

        {showSummary && (
          <div data-ui="console-summary">
            <Row>
              <StatusStat
                label={t("common.queued")}
                value={pending + processing}
                status="neutral"
              />
              <StatusStat label={t("common.succeeded")} value={done} status="success" />
              <StatusStat label={t("common.failed")} value={failed} status="danger" />
              <StatusStat
                label={t("console.estRemaining")}
                value={active > 0 ? `~${etaSec}s` : t("console.etaNone")}
                status="neutral"
              />
              <Button onClick={resetSessionStats} size="compact">
                {t("common.resetStats")}
              </Button>
            </Row>
          </div>
        )}

        <Outlet context={{ config }} />
      </Stack>
      <VersionBadge />
    </div>
  );
}
