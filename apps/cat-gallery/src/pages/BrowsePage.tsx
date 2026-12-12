import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ActivityIndicator, Badge, Button } from "@ilovecode33/ui";
import { enterFullscreen, exitFullscreen, isFullscreen } from "@ilovecode33/photo-wall";
import { useGallery } from "../context/GalleryContext";
import { useI18n } from "../i18n/I18nContext";
import styles from "./BrowsePage.module.css";

/**
 * URL of the largest `w`-descriptor candidate in a srcset (variants are
 * emitted ascending, but parse properly so ordering never matters). Used as
 * the lightbox/hero `src` fallback so no-srcset browsers still get the
 * full-size variant instead of the wall-sized one.
 */
export function largestSrcFromSrcSet(srcSet: string | undefined): string | undefined {
  if (!srcSet) return undefined;
  let best: string | undefined;
  let bestWidth = -1;
  for (const candidate of srcSet.split(",")) {
    const [url, descriptor] = candidate.trim().split(/\s+/);
    const width = descriptor?.endsWith("w") ? Number.parseInt(descriptor, 10) : 0;
    if (url && width > bestWidth) {
      best = url;
      bestWidth = width;
    }
  }
  return best;
}

/**
 * Non-fullscreen browsing view for phones and desktop browsers: a responsive
 * thumbnail grid (thumb variant) with a large-photo lightbox (wall/full
 * variants via srcset). The /show wall remains the TV/display surface; this
 * page is the clear-viewing path when there is no fullscreen display.
 */
export default function BrowsePage() {
  const { images, loading } = useGallery();
  const { t } = useI18n();
  const photos = images.filter((image) => image.thumbSrc || image.src);
  const [selected, setSelected] = useState<number | null>(null);
  const navigate = useNavigate();
  const [isFs, setIsFs] = useState(() => isFullscreen());
  const touchStartX = useRef<number | null>(null);

  // True browser fullscreen from inside the lightbox (best-effort: iOS
  // Safari rejects it and the fixed lightbox remains the fullscreen surface).
  useEffect(() => {
    if (selected === null) return;
    const sync = () => setIsFs(isFullscreen());
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [selected]);
  const toggleFullscreen = useCallback(() => {
    if (isFullscreen()) void exitFullscreen();
    else void enterFullscreen();
  }, []);

  const close = useCallback(() => setSelected(null), []);
  const step = useCallback(
    (delta: number) => {
      setSelected((current) =>
        current === null ? current : Math.min(photos.length - 1, Math.max(0, current + delta)),
      );
    },
    [photos.length],
  );

  useEffect(() => {
    if (selected === null) return;
    // Focus lands on Close via its autoFocus at lightbox mount (not on every
    // navigation step, which would steal the tapped control's focus).
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "ArrowRight") step(1);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [selected, close, step]);

  if (loading) {
    return (
      <div className={styles.page}>
        <ActivityIndicator label={t("common.loading")} />
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className={styles.page}>
        <p className={styles.state}>{t("browse.empty")}</p>
      </div>
    );
  }

  const current = selected !== null ? photos[selected] : undefined;

  return (
    <div className={styles.page}>
      <div inert={selected !== null}>
        <header className={styles.header}>
          <Button
            variant="plain"
            size="compact"
            icon="‹"
            aria-label={t("browse.backToShow")}
            onClick={() => navigate("/show")}
          >
            {t("browse.backToShow")}
          </Button>
          <h1>{t("browse.title")}</h1>
        </header>
        <section className={styles.hero} aria-labelledby="browse-cat-name">
          <button
            type="button"
            className={styles.heroBtn}
            onClick={() => setSelected(0)}
            aria-label={photos[0].title || t("browse.featured")}
          >
            <img
              className={styles.heroImg}
              src={largestSrcFromSrcSet(photos[0].srcSet) ?? photos[0].src}
              srcSet={photos[0].srcSet}
              sizes="(max-width: 768px) 100vw, 1200px"
              fetchPriority="high"
              decoding="async"
              alt={photos[0].title || t("browse.catName")}
              style={
                photos[0].width && photos[0].height
                  ? { aspectRatio: `${photos[0].width} / ${photos[0].height}` }
                  : undefined
              }
            />
          </button>
          <div className={styles.heroInfo}>
            <h2 id="browse-cat-name" className={styles.heroName}>
              {t("browse.catName")}
            </h2>
            <span className={styles.heroBadges}>
              <Badge tone="neutral">{t("browse.catBirthday")}</Badge>
              <Badge tone="success">{t("browse.catSpayed")}</Badge>
            </span>
          </div>
        </section>
        <ul className={styles.grid}>
          {photos.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className={styles.thumb}
                onClick={() => setSelected(index)}
                aria-label={image.title || t("browse.photo")}
              >
                <img
                  className={styles.thumbImg}
                  src={image.thumbSrc || image.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={
                    image.width && image.height
                      ? { aspectRatio: `${image.width} / ${image.height}` }
                      : undefined
                  }
                />
                {image.title ? <span className={styles.thumbTitle}>{image.title}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && selected !== null ? (
        <div
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label={current.title || t("browse.title")}
          onTouchStart={(event) => {
            // Swipes starting on a button belong to the button's click.
            touchStartX.current =
              (event.target as HTMLElement).closest("button") === null
                ? (event.touches[0]?.clientX ?? null)
                : null;
          }}
          onTouchEnd={(event) => {
            const startX = touchStartX.current;
            touchStartX.current = null;
            if (startX === null) return;
            const delta = (event.changedTouches[0]?.clientX ?? startX) - startX;
            if (delta <= -40) step(1);
            else if (delta >= 40) step(-1);
          }}
        >
          <Button
            autoFocus
            variant="plain"
            size="compact"
            icon="✕"
            className={styles.closeBtn}
            onClick={close}
            aria-label={t("browse.close")}
          />
          <Button
            variant="plain"
            size="compact"
            icon="⛶"
            className={styles.fsBtn}
            onClick={toggleFullscreen}
            aria-label={t("browse.fullscreen")}
            aria-pressed={isFs}
          />
          <div className={styles.lightboxStage}>
            <img
              className={styles.lightboxImg}
              src={largestSrcFromSrcSet(current.srcSet) ?? current.src}
              srcSet={current.srcSet}
              sizes="100vw"
              fetchPriority="high"
              decoding="async"
              alt={current.title}
              style={
                current.width && current.height
                  ? { aspectRatio: `${current.width} / ${current.height}` }
                  : undefined
              }
            />
          </div>
          {current.title ? <p className={styles.lightboxTitle}>{current.title}</p> : null}
          <div className={styles.lightboxBar}>
            <Button
              variant="plain"
              size="compact"
              icon="‹"
              className={styles.navBtn}
              onClick={() => step(-1)}
              disabled={selected === 0}
              aria-label={t("browse.previous")}
            />
            <span aria-live="polite">
              {selected + 1} / {photos.length}
            </span>
            <Button
              variant="plain"
              size="compact"
              icon="›"
              className={styles.navBtn}
              onClick={() => step(1)}
              disabled={selected === photos.length - 1}
              aria-label={t("browse.next")}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
