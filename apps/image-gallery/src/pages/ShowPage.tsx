import { useCallback, useEffect, useState } from "react";
import { Presentation } from "../components/Presentation";
import { VersionBadge } from "../components/VersionBadge";
import { useGallery } from "../context/GalleryContext";
import { useRoom } from "../context/RoomContext";
import { enterFullscreen, isFullscreen } from "@ilovecode33/photo-wall";
import { useI18n } from "../i18n/I18nContext";
import styles from "./ShowPage.module.css";

export default function ShowPage() {
  const { shuffled, loading } = useGallery();
  const { params, state, sendStatus } = useRoom();
  const { t } = useI18n();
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

  const handleStatus = useCallback(
    (status: { frames: number; images: number }) => {
      sendStatus({
        seed: state.seed,
        frames: status.frames,
        images: status.images,
        online: true,
        updatedAt: new Date().toISOString(),
      });
    },
    [sendStatus, state.seed],
  );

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
          wallParams={params}
          wallSeed={state.seed}
          playing={state.playing}
          speed={state.speed}
          onStatus={handleStatus}
        />
      )}

      {!full && (
        <div className={styles["fs-prompt"]}>
          <div className={styles["fs-prompt-icon"]} aria-hidden="true">
            ⛶
          </div>
          <div className={styles["fs-prompt-title"]}>{t("show.fullscreenTitle")}</div>
          <div className={styles["fs-prompt-sub"]}>{t("show.fullscreenSub")}</div>
        </div>
      )}
      <VersionBadge />
    </div>
  );
}
