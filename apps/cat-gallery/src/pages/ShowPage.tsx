import { useCallback, useEffect, useState } from "react";
import { SliderRow } from "@ilovecode33/ui";
import { Presentation } from "../components/Presentation";
import { VersionBadge } from "../components/VersionBadge";
import { useGallery } from "../context/GalleryContext";
import {
  clampSpeed,
  parseStoredSpeed,
  SPEED_DEFAULT,
  SPEED_MAX,
  SPEED_MIN,
  SPEED_STEP,
  SPEED_STORAGE_KEY,
} from "../utils/speed";
import { DEFAULT_WALL_PARAMS, enterFullscreen, isFullscreen } from "@ilovecode33/photo-wall";
import { useI18n } from "../i18n/I18nContext";
import styles from "./ShowPage.module.css";

export default function ShowPage() {
  const { shuffled, loading } = useGallery();
  const { t } = useI18n();
  // Static deployment: no realtime room — wall params are the photo-wall
  // defaults and the seed is fixed for this session.
  const [wallSeed] = useState(() => Math.floor(Math.random() * 0xffffffff));
  const [full, setFull] = useState(isFullscreen());
  // Pan/slide speed multiplier, persisted so a dedicated display keeps the
  // operator's choice across reloads.
  const [speed, setSpeed] = useState<number>(() => {
    try {
      return parseStoredSpeed(window.localStorage.getItem(SPEED_STORAGE_KEY));
    } catch {
      return SPEED_DEFAULT;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(SPEED_STORAGE_KEY, String(speed));
    } catch {
      // storage unavailable — the speed still applies for this session
    }
  }, [speed]);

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
  // pressing F requests it. Browsers silently reject otherwise. +/− adjust
  // the pan speed (also reachable in fullscreen, where the slider hides).
  const goFull = useCallback(() => {
    void enterFullscreen();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "f" || e.key === "F") && !isFullscreen()) {
        e.preventDefault();
        goFull();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setSpeed((current) => clampSpeed(current + SPEED_STEP));
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setSpeed((current) => clampSpeed(current - SPEED_STEP));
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
          <div className={styles["fs-prompt-title"]}>{t("show.fullscreenTitle")}</div>
          <div className={styles["fs-prompt-sub"]}>{t("show.fullscreenSub")}</div>
        </div>
      )}
      {!full && (
        <div className={styles["speed-control"]} onClick={(e) => e.stopPropagation()}>
          <SliderRow
            label={t("show.speed")}
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={SPEED_STEP}
            value={speed}
            fmt={(v) => `${v}×`}
            onChange={(v) => setSpeed(clampSpeed(v))}
          />
        </div>
      )}
      <VersionBadge />
    </div>
  );
}
