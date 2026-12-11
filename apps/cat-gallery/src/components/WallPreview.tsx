import { useEffect, useRef, useState } from "react";
import { Presentation } from "../components/Presentation";
import { useGallery } from "../context/GalleryContext";
import { useRoom } from "../context/RoomContext";
import { useI18n } from "../i18n/I18nContext";
import { Button } from "../ui";
import styles from "./WallPreview.module.css";

/**
 * A live, scaled-down Photo Wall rendered with the exact same Presentation
 * component as the fullscreen display. The inner stage is a real 100vw×100vh
 * viewport (so all vw/vh based geometry, shadows and rails resolve exactly as
 * on the TV), then the whole stage is CSS-scaled into the preview box.
 */
export function WallPreview() {
  const { shuffled } = useGallery();
  const { params, state } = useRoom();
  const { t } = useI18n();
  const boxRef = useRef<HTMLDivElement>(null);
  const VIRTUAL_W = 1920;
  const [scale, setScale] = useState(0.3);
  // On phones preview the TV's 16:9 aspect, not the phone's portrait aspect —
  // the display is a landscape TV and would never show a portrait viewport.
  const [aspect, setAspect] = useState(() =>
    typeof window !== "undefined" && window.innerWidth >= 760
      ? window.innerWidth / window.innerHeight
      : 16 / 9,
  );
  const [expanded, setExpanded] = useState(true);

  // Scale = box width / real viewport width, so a 100vw stage fits exactly.
  useEffect(() => {
    const measure = () => {
      const width = boxRef.current?.clientWidth ?? 0;
      if (width > 0 && window.innerWidth > 0) {
        // The virtual stage is always 1920px wide so the geometry solver sees a
        // consistent coordinate space; scale maps it into the preview box.
        setScale(width / VIRTUAL_W);
        setAspect(window.innerWidth >= 760 ? window.innerWidth / window.innerHeight : 16 / 9);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (boxRef.current) observer.observe(boxRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div className={`${styles["wall-preview"]} ${expanded ? "expanded" : ""}`}>
      <div className={styles["wall-preview-head"]}>
        <h2>{t("wall.preview")}</h2>
        <div className={styles["wall-preview-tools"]}>
          <span className={styles["wall-preview-note"]}>{t("wall.previewNote")}</span>
          <Button size="compact" onClick={() => setExpanded((v) => !v)}>
            {expanded ? t("wall.hide") : t("wall.show")}
          </Button>
        </div>
      </div>

      {expanded && (
        <div
          className={styles["wall-preview-box"]}
          ref={boxRef}
          style={{ aspectRatio: `${aspect}` }}
        >
          <div
            className={styles["wall-preview-stage"]}
            style={{
              width: `${VIRTUAL_W}px`,
              height: `${Math.round(VIRTUAL_W / aspect)}px`,
              transform: `scale(${scale})`,
            }}
          >
            <Presentation
              images={shuffled}
              screensaver="wall"
              open={shuffled.length > 0}
              standalone
              wallParams={params}
              wallSeed={state.seed}
              playing={state.playing}
              speed={state.speed}
            />
          </div>
        </div>
      )}
    </div>
  );
}
