import { useCallback, useEffect, useRef, useState } from "react";
import { useGallery } from "../context/GalleryContext";
import { useI18n } from "../i18n/I18nContext";
import styles from "./BrowsePage.module.css";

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
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  const close = useCallback(() => setSelected(null), []);
  const step = useCallback(
    (delta: number) => {
      setSelected((current) =>
        current === null ? current : Math.min(photos.length - 1, Math.max(0, current + delta)),
      );
    },
    [photos.length],
  );

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (selected === null) {
      wasOpenRef.current = false;
      return;
    }
    // Focus Close only on the closed→open transition, not on every
    // navigation step (which would steal focus from the tapped control).
    if (!wasOpenRef.current) {
      closeRef.current?.focus();
      wasOpenRef.current = true;
    }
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
        <p className={styles.state} role="status">
          {t("common.loading")}
        </p>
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
          <h1>{t("browse.title")}</h1>
        </header>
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
          <button
            ref={closeRef}
            type="button"
            className={styles.closeBtn}
            onClick={close}
            aria-label={t("browse.close")}
          >
            ✕
          </button>
          <img
            className={styles.lightboxImg}
            src={current.src}
            srcSet={current.srcSet}
            sizes="100vw"
            fetchPriority="high"
            decoding="async"
            alt={current.title}
          />
          {current.title ? <p className={styles.lightboxTitle}>{current.title}</p> : null}
          <div className={styles.lightboxBar}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => step(-1)}
              disabled={selected === 0}
              aria-label={t("browse.previous")}
            >
              ‹
            </button>
            <span aria-live="polite">
              {selected + 1} / {photos.length}
            </span>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => step(1)}
              disabled={selected === photos.length - 1}
              aria-label={t("browse.next")}
            >
              ›
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
