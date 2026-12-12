import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Presentation } from "../components/Presentation";
import { VersionBadge } from "../components/VersionBadge";
import { useGallery } from "../context/GalleryContext";
import { DEFAULT_WALL_PARAMS, enterFullscreen, isFullscreen } from "@ilovecode33/photo-wall";
import { useI18n } from "../i18n/I18nContext";
import styles from "./ShowPage.module.css";

export default function ShowPage() {
  // `speed` is the server-side gallery setting (set from the admin page and
  // delivered with the manifest) — this display device just applies it.
  const { shuffled, loading, speed } = useGallery();
  const { t } = useI18n();
  // Static deployment: no realtime room — wall params are the photo-wall
  // defaults and the seed is fixed for this session.
  const [wallSeed] = useState(() => Math.floor(Math.random() * 0xffffffff));
  const [full, setFull] = useState(isFullscreen());

  // Track fullscreen state (also handles Esc / F11 exit).
  useEffect(() => {
    const sync = () => setFull(isFullscreen());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange" as never, sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange" as never, sync);
    };
  }, []);

  // Fullscreen must be triggered by a user gesture, so clicking anywhere or
  // pressing F requests it. Browsers silently reject otherwise.
  const goFull = useCallback(() => {
    void enterFullscreen();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "f" || e.key === "F") && !isFullscreen()) {
        e.preventDefault();
        goFull();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goFull]);

  return (
    <div className={styles["show-page"]} onClick={full ? undefined : goFull}>
      {loading ? (
        <div className={styles["page-loading"]}>{t("common.loading")}</div>
      ) : (
        <Presentation
          images={shuffled}
          screensaver="wall"
          open={shuffled.length > 0}
          standalone
          wallParams={DEFAULT_WALL_PARAMS}
          wallSeed={wallSeed}
          speed={speed}
        />
      )}

      {!full && (
        <div className={styles["fs-prompt"]}>
          <div className={styles["fs-prompt-icon"]} aria-hidden="true">
            ⛶
          </div>
          <span className={styles["fs-prompt-text"]}>
            <span className={styles["fs-prompt-title"]}>{t("show.fullscreenTitle")}</span>
            <span className={styles["fs-prompt-sub"]}>{t("show.fullscreenSub")}</span>
          </span>
          <Link
            className={styles["fs-browse-link"]}
            to="/browse"
            onClick={(event) => event.stopPropagation()}
          >
            {t("show.browseInstead")}
          </Link>
        </div>
      )}
      <VersionBadge />
    </div>
  );
}
