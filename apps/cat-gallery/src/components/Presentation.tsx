import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GalleryImage } from "@ilovecode33/image-gallery-r2";
import type { ScreensaverId } from "../screensaver";
import {
  FLOAT_SLOTS,
  MOBILE_SLOTS,
  TILE_SLOTS,
  cycleScreensaver,
  wallStripMatchesImages,
  wrapImages,
} from "../screensaver";
import {
  PhotoWall,
  createWallTiles,
  DEFAULT_WALL_PARAMS,
  enterFullscreen,
  exitFullscreen,
  isFullscreen,
  type WallTile,
  type WallParams,
} from "@ilovecode33/photo-wall";
import { EFFECTS, type EffectId } from "../effects";
import { useI18n } from "../i18n/I18nContext";
import styles from "./Presentation.module.css";

const cx = (...parts: Array<string | undefined | false>) => parts.filter(Boolean).join(" ");

const SLIDE_INTERVAL = 8000;
/** Frames per tile. */
const FRAMES_PER_TILE = 4;
/**
 * Number of DISTINCT tiles laid end-to-end on the scrolling strip. The camera
 * glides across all of them; because the strip is mirrored ([A..N, A..N]) the
 * -50% wrap is seamless. More tiles = more different photos pass the view.
 */
const WALL_TILE_COUNT = 8;
/** Total photos to request for the whole strip (4 per tile, some slack). */
const WALL_POOL_SIZE = WALL_TILE_COUNT * FRAMES_PER_TILE;

/** Persist the rolling queue so a reload restores the exact view in progress. */
const QUEUE_STORAGE_KEY = "gallery.wall.queue.v1";

interface WallStrip {
  /** N distinct tiles; tile i is rendered at pass i and pass N+i (mirrored). */
  tiles: WallTile[];
  /** N*4 photos; tile i uses photos[i*4 .. i*4+4). Fixed — never swapped. */
  photos: GalleryImage[];
}

function loadWallStrip(): WallStrip | null {
  try {
    const raw = sessionStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<WallStrip>;
    if (!Array.isArray(d.tiles) || d.tiles.length < 1) return null;
    if (!Array.isArray(d.photos) || d.photos.length < d.tiles.length * FRAMES_PER_TILE) return null;
    return { tiles: d.tiles, photos: d.photos };
  } catch {
    return null;
  }
}

function saveWallStrip(strip: WallStrip): void {
  try {
    sessionStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(strip));
  } catch {
    // storage full / disabled — persistence is best-effort
  }
}

const floatVars = (slot: (typeof FLOAT_SLOTS)[number], z: number) =>
  ({
    "--x": `${slot.x}%`,
    "--y": `${slot.y}%`,
    "--w": `${slot.w}vw`,
    "--rot": `${slot.rot}deg`,
    "--ry": `${slot.ry ?? 0}deg`,
    "--rx": `${slot.rx ?? 0}deg`,
    "--scale": String(slot.scale ?? 1),
    "--ratio": String(slot.ratio),
    "--dur": `${slot.dur}s`,
    "--delay": `${slot.delay}s`,
    "--blur": `${slot.blur ?? 0}px`,
    "--opacity": String(slot.opacity ?? 1),
    zIndex: z,
  }) as React.CSSProperties;

const mobileVars = (slot: (typeof MOBILE_SLOTS)[number]) =>
  ({
    "--x": `${slot.x}%`,
    "--y": `${slot.y}%`,
    "--w": `${slot.w}vw`,
    "--rot": `${slot.rot}deg`,
    "--ratio": String(slot.ratio),
    "--line": `${Math.max(slot.y - 6, 3)}vh`,
  }) as React.CSSProperties;

function Scene({
  style,
  images,
  wallStrip,
  index,
  fitClass,
  wallTiles,
  wallParams,
  wallSeed,
  imageRatios,
  viewportAspect,
  speed,
  playing,
}: {
  style: ScreensaverId;
  images: GalleryImage[];
  /** The scrolling strip of tiles + their fixed photos (from /api/playlist). */
  wallStrip: WallStrip | null;
  index: number;
  fitClass: string | undefined;
  wallTiles: WallTile[];
  wallParams: WallParams;
  wallSeed: number;
  imageRatios: Map<string, number>;
  viewportAspect: number;
  speed: number;
  playing: boolean;
}) {
  const current = images[index];
  const key = (prefix: string, i: number, image?: GalleryImage) =>
    `${prefix}-${i}-${image?.id ?? "x"}`;

  switch (style) {
    case "classic":
      return (
        <img
          className={cx(styles.photo, styles.full, fitClass)}
          src={current?.src ?? ""}
          srcSet={current?.srcSet}
          sizes="100vw"
          fetchPriority="high"
          alt=""
          draggable="false"
        />
      );
    case "kenburns":
      return (
        <img
          className={cx(styles.photo, styles.kb, index % 2 ? styles.reverse : undefined, fitClass)}
          src={current?.src ?? ""}
          srcSet={current?.srcSet}
          sizes="100vw"
          fetchPriority="high"
          alt=""
          draggable="false"
        />
      );
    case "flipup": {
      const back = wrapImages(images, index + 1, 2);
      return (
        <>
          {back.map((image, position) => (
            <div
              key={key("back", position, image)}
              className={cx(styles["flip-back"], styles[`flip-back-${position}`])}
              aria-hidden="true"
            >
              <img className={styles.photo} src={image.src} alt="" draggable="false" />
            </div>
          ))}
          <div className={cx(styles["flip-photo"], fitClass)}>
            <img
              className={styles.photo}
              src={current?.src ?? ""}
              srcSet={current?.srcSet}
              sizes="100vw"
              fetchPriority="high"
              alt=""
              draggable="false"
              decoding="async"
            />
          </div>
        </>
      );
    }
    case "floating": {
      const picked = wrapImages(images, index, FLOAT_SLOTS.length);
      return (
        <>
          {FLOAT_SLOTS.map((slot, position) => (
            <div
              key={key("float", position, picked[position])}
              className={styles["float-slot"]}
              style={floatVars(slot, position)}
            >
              <div className={styles["float-photo"]}>
                <img
                  className={styles.photo}
                  src={picked[position]?.src ?? ""}
                  alt=""
                  draggable="false"
                />
              </div>
            </div>
          ))}
        </>
      );
    }
    case "reflections": {
      const picked = wrapImages(images, index, 4);
      const grid = (prefix: string) => (
        <div className={styles["reflection-grid"]}>
          {picked.map((image, position) => (
            <img
              key={key(prefix, position, image)}
              className={styles.photo}
              src={image.src}
              alt=""
              draggable="false"
            />
          ))}
        </div>
      );
      return (
        <div className={styles["reflection-stage"]}>
          <div className={styles["reflection-group"]}>
            {grid("front")}
            <div className={styles["reflection-floor"]} aria-hidden="true">
              {grid("mirror")}
            </div>
          </div>
        </div>
      );
    }
    case "origami": {
      const picked = wrapImages(images, index, 4);
      const facets = ["a", "b", "c", "d"];
      return (
        <div className={styles["origami-stage"]}>
          {picked.map((image, position) => (
            <div
              key={key("orig", position, image)}
              className={cx(styles["origami-facet"], styles[`facet-${facets[position]}`])}
              style={{ "--d": `${position * 90}ms` } as React.CSSProperties}
            >
              <img className={styles.photo} src={image.src} alt="" draggable="false" />
            </div>
          ))}
          <span className={cx(styles["origami-crease"], styles["crease-v"])} />
          <span className={cx(styles["origami-crease"], styles["crease-h"])} />
        </div>
      );
    }
    case "tiles": {
      const picked = wrapImages(images, index * 3, TILE_SLOTS.length);
      return (
        <div className={styles.mosaic}>
          {picked.map((image, position) => {
            const slot = TILE_SLOTS[position];
            const delay = (position % 4) * 85 + (position > 3 ? 90 : 0);
            return (
              <div
                key={key("tile", position, image)}
                className={styles["mosaic-tile"]}
                style={
                  {
                    gridArea: `${slot.r} / ${slot.c} / span ${slot.rs} / span ${slot.cs}`,
                    "--d": `${delay}ms`,
                  } as React.CSSProperties
                }
              >
                <img className={styles.photo} src={image.src} alt="" draggable="false" />
              </div>
            );
          })}
        </div>
      );
    }
    case "panels": {
      const picked = wrapImages(images, index, 4);
      return (
        <div className={styles["panel-stage"]}>
          {picked.map((image, position) => (
            <div key={key("panel", position, image)} className={styles["panel-cell"]}>
              <img
                className={styles.photo}
                src={image.src}
                alt=""
                draggable="false"
                style={
                  {
                    "--d": `${position * 110}ms`,
                    "--from": position % 2 ? "14%" : "-14%",
                  } as React.CSSProperties
                }
              />
            </div>
          ))}
        </div>
      );
    }
    case "mobile":
    case "holiday": {
      const picked = wrapImages(images, index, MOBILE_SLOTS.length);
      const holiday = style === "holiday";
      const backdrop = current?.src ?? "";
      const bokeh = [
        { x: 6, y: 18, s: 190, d: 26 },
        { x: 82, y: 12, s: 240, d: 32 },
        { x: 16, y: 72, s: 260, d: 29 },
        { x: 70, y: 78, s: 210, d: 24 },
        { x: 46, y: 8, s: 150, d: 34 },
      ];
      return (
        <>
          <div
            className={styles["mobile-ambient"]}
            style={{ backgroundImage: `url('${backdrop}')` }}
          />
          <div className={styles["mobile-veil"]} />
          {bokeh.map((item, position) => (
            <span
              key={`bokeh-${position}`}
              className={styles.bokeh}
              style={
                {
                  "--x": `${item.x}%`,
                  "--y": `${item.y}%`,
                  "--s": `${item.s}px`,
                  "--d": `${item.d}s`,
                } as React.CSSProperties
              }
            />
          ))}
          <div className={styles["mobile-sway"]}>
            <div className={cx(styles.rod, styles["rod-top"])} />
            <div className={cx(styles.rod, styles["rod-left"])} />
            <div className={cx(styles.rod, styles["rod-right"])} />
            {holiday &&
              Array.from({ length: 11 }, (_, position) => (
                <span
                  key={`bulb-${position}`}
                  className={styles.bulb}
                  style={
                    {
                      "--x": `${9 + position * 8.2}%`,
                      "--delay": `-${(position % 5) * 0.43}s`,
                    } as React.CSSProperties
                  }
                />
              ))}
            {picked.map((image, position) => (
              <div
                key={key("mobile", position, image)}
                className={styles["mobile-piece"]}
                style={mobileVars(MOBILE_SLOTS[position])}
              >
                <span className={styles["mobile-string"]} />
                <div className={styles["mobile-frame"]}>
                  <img className={styles.photo} src={image.src} alt="" draggable="false" />
                </div>
              </div>
            ))}
          </div>
        </>
      );
    }
    case "wall": {
      // The endless, flicker-free wall lives in @ilovecode33/photo-wall. The
      // app only owns the playlist strip and the live tuning values.
      const fallbackTiles =
        wallTiles.length >= 2 ? wallTiles : createWallTiles(wallSeed || 1, wallParams);
      return (
        <PhotoWall
          images={
            wallStrip?.photos ?? wrapImages(images, 0, fallbackTiles.length * FRAMES_PER_TILE)
          }
          tiles={wallStrip?.tiles ?? fallbackTiles}
          params={wallParams}
          seed={wallSeed || undefined}
          speed={speed}
          playing={playing}
          viewportAspect={viewportAspect}
          imageRatios={imageRatios}
        />
      );
    }
    case "vintage": {
      const stack = wrapImages(images, index + 1, 3);
      const backdrop = wrapImages(images, index, 6);
      return (
        <>
          <div className={styles["vintage-bg"]} aria-hidden="true">
            {backdrop.map((image, position) => (
              <img
                key={key("bg", position, image)}
                className={styles.photo}
                src={image.src}
                alt=""
                draggable="false"
              />
            ))}
          </div>
          <div className={styles["vintage-stack"]} aria-hidden="true">
            {stack.map((image, position) => (
              <div
                key={key("stack", position, image)}
                className={cx(styles["vintage-print"], styles[`stack-${position}`])}
              >
                <img className={styles.photo} src={image.src} alt="" draggable="false" />
              </div>
            ))}
          </div>
          <div className={cx(styles["vintage-print"], styles["vintage-front"])}>
            <img className={styles.photo} src={current?.src ?? ""} alt="" draggable="false" />
          </div>
        </>
      );
    }
    default:
      return null;
  }
}

export interface PresentationProps {
  images: GalleryImage[];
  screensaver: ScreensaverId;
  open: boolean;
  standalone?: boolean;
  onClose?: () => void;
  onStyleChange?: (id: ScreensaverId) => void;
  onEffectCycle?: () => void;
  effect?: EffectId;
  wallParams?: WallParams | null;
  wallSeed?: number | null;
  /** Remote play/pause from the console. */
  playing?: boolean;
  /** Playback speed multiplier (pan + slide interval). */
  speed?: number;
  onStatus?: (status: { frames: number; images: number }) => void;
}

export function Presentation({
  images,
  screensaver,
  open,
  standalone = false,
  onClose,
  onStyleChange,
  onEffectCycle,
  effect = "none",
  wallParams,
  wallSeed,
  playing: remotePlaying,
  speed = 1,
  onStatus,
}: PresentationProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const { t } = useI18n();
  // Measure the root element, not window: on /show they are the same, but in
  // the scaled preview the root is a 1920px virtual stage (often 16:9 even on
  // a portrait phone) and geometry must follow that stage's aspect.
  const rootRef = useRef<HTMLDivElement>(null);
  const [viewportAspect, setViewportAspect] = useState(16 / 9);
  useEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      if (el && el.clientHeight > 0) setViewportAspect(el.clientWidth / el.clientHeight);
      else if (window.innerHeight > 0) setViewportAspect(window.innerWidth / window.innerHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (rootRef.current) observer.observe(rootRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const orderRef = useRef<number[]>([]);
  const cursorRef = useRef(0);

  // Build a shuffled deck so every run has a new story.
  const buildDeck = useCallback(() => {
    const count = images.length;
    const deck = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    orderRef.current = deck;
  }, [images.length]);

  // Wall generation — rebuild when params / seed change.
  const activeParams = wallParams ?? DEFAULT_WALL_PARAMS;
  const seed = wallSeed ?? 1;
  const wallTiles = useMemo(() => createWallTiles(seed >>> 0, activeParams), [seed, activeParams]);
  // The wall keeps a rolling queue of photos. New batches are APPENDED to the
  // tail (not a whole-set replacement) and consumed photos are trimmed from
  // the head. Because the visible window keeps its position and each frame is
  // keyed by image src, new photos only appear as the view slides into them —
  // never as a flicker/reflow of the photos already on screen.
  // Restore synchronously on the FIRST render so a hot-swap (or reload) shows
  // the exact same strip immediately — no flash of a freshly shuffled wall.
  const restored = useRef(loadWallStrip());
  // A strip saved by an earlier session may predate photos uploaded since
  // (or reference purged ones) — only restore it when it still represents
  // the current gallery, otherwise the first-fill effect rebuilds it.
  const [wallStrip, setWallStrip] = useState<WallStrip | null>(() =>
    restored.current && wallStripMatchesImages(restored.current, images) ? restored.current : null,
  );

  // Batches come from the already-loaded gallery pool (props.images) with a
  // rotating offset — no per-batch network fetch on the static deployment.
  const batchOffset = useRef(0);
  const fetchBatch = useCallback(
    async (count: number): Promise<GalleryImage[]> => {
      if (images.length === 0) return [];
      const start = batchOffset.current;
      batchOffset.current = (start + count) % images.length;
      return wrapImages(images, start, count);
    },
    [images],
  );

  // Build a strip from the whole current collection: each tile gets its
  // own 4 photos, fixed in place until the gallery itself changes. The
  // camera then glides along the strip; photos never swap mid-pan, so
  // nothing flickers while it moves.
  const buildStrip = useCallback(async (): Promise<WallStrip | null> => {
    const batch = await fetchBatch(WALL_POOL_SIZE);
    if (batch.length < FRAMES_PER_TILE) return null;
    const tiles = Array.from(
      { length: WALL_TILE_COUNT },
      (_, i) => createWallTiles((seed >>> 0) + i * 7919, activeParams)[i % 2],
    );
    // Wrap the pool so every tile always has 4 photos even on small galleries.
    const photos = wrapImages(batch, 0, WALL_TILE_COUNT * FRAMES_PER_TILE);
    return { tiles, photos };
  }, [fetchBatch, seed, activeParams]);

  // First fill (or refills after uploads/purges): rebuild whenever there is
  // no strip yet or the existing strip no longer matches the gallery.
  useEffect(() => {
    if (!open || screensaver !== "wall") return;
    if (wallStrip && wallStripMatchesImages(wallStrip, images)) return;
    let cancelled = false;
    void buildStrip().then((strip) => {
      if (cancelled || !strip) return;
      setWallStrip(strip);
      saveWallStrip(strip);
    });
    return () => {
      cancelled = true;
    };
  }, [open, screensaver, wallStrip, images, buildStrip]);

  const [imageRatios, setImageRatios] = useState<Map<string, number>>(new Map());

  // Preload dimensions only for legacy images that lack stored width/height,
  // and only for the photos actually in the current wall batch. Most images
  // carry dimensions from upload time, so probing the whole gallery would
  // download and decode every full-size photo for no benefit.
  useEffect(() => {
    const ratios = new Map<string, number>(imageRatios);
    let changed = false;
    for (const img of wallStrip?.photos ?? []) {
      if (img.width > 0 && img.height > 0) continue; // stored ratio covers it
      if (ratios.has(img.src)) continue;
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
          ratios.set(img.src, probe.naturalWidth / probe.naturalHeight);
          setImageRatios(new Map(ratios));
        }
      };
      probe.src = img.src;
      changed = true;
    }
    if (changed) setImageRatios(new Map(ratios));
  }, [wallStrip]);

  // Open/reset logic — run ONLY when presentation actually opens (false→true).
  // It must NOT depend on images.length: adding/removing a photo (upload, dedup
  // reuse, deployment refresh) would otherwise rebuild the deck and jump the
  // display back to the start. New images flow in as props without a reset.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;
    buildDeck();
    const deck = orderRef.current;
    const startAt = Math.max(
      deck.indexOf(Math.min(Math.max(0, 0), Math.max(images.length - 1, 0))),
      0,
    );
    if (startAt > 0) {
      [deck[0], deck[startAt]] = [deck[startAt], deck[0]];
    }
    cursorRef.current = 0;
    setIndex(deck[0] ?? 0);
    setPlaying(true);
    if (!standalone) queueMicrotask(() => document.querySelector<HTMLElement>(".overlay")?.focus());
  }, [open, standalone, buildDeck]);

  // Report shower status
  useEffect(() => {
    if (!standalone || !onStatus) return;
    const timer = window.setInterval(() => {
      const frames = document.querySelectorAll("[data-wall-frame]").length;
      onStatus({ frames, images: images.length });
    }, 2000);
    return () => window.clearInterval(timer);
  }, [standalone, onStatus, images.length]);

  // Auto advance
  const step = useCallback(
    (delta: number) => {
      if (images.length < 2) return;
      if (orderRef.current.length !== images.length) buildDeck();
      let next = cursorRef.current + delta;
      if (next >= orderRef.current.length) {
        const current = index;
        buildDeck();
        if (orderRef.current[0] === current && orderRef.current[1] !== undefined) {
          [orderRef.current[0], orderRef.current[1]] = [orderRef.current[1], orderRef.current[0]];
        }
        next = 0;
      } else if (next < 0) {
        buildDeck();
        next = orderRef.current.length - 1;
      }
      cursorRef.current = next;
      setIndex(orderRef.current[next]);
      // The wall never swaps photos on step — the camera glides along a fixed
      // strip instead (see the 'wall' case in Scene). No photo = no flicker.
    },
    [buildDeck, images.length, index],
  );

  useEffect(() => {
    if (!open || remotePlaying === false || !playing || images.length < 2) return;
    const interval = SLIDE_INTERVAL / (speed > 0 ? speed : 1);
    const timer = window.setTimeout(() => step(1), interval);
    return () => window.clearTimeout(timer);
  }, [open, remotePlaying, playing, images.length, index, step, speed]);

  // Keyboard / click controls (non-standalone)
  useEffect(() => {
    if (!open || standalone) return;
    const onKey = (event: KeyboardEvent) => {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
          event.preventDefault();
          step(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
          event.preventDefault();
          step(-1);
          break;
        case " ":
        case "p":
        case "P":
          event.preventDefault();
          setPlaying((p) => !p);
          break;
        case "s":
        case "S":
          event.preventDefault();
          onStyleChange?.(cycleScreensaver(screensaver));
          break;
        case "c":
        case "C":
          event.preventDefault();
          setFit((f) => (f === "cover" ? "contain" : "cover"));
          break;
        case "f":
        case "F":
          event.preventDefault();
          if (!isFullscreen()) void enterFullscreen();
          break;
        case "e":
        case "E":
          event.preventDefault();
          onEffectCycle?.();
          break;
        case "Escape":
          event.preventDefault();
          onClose?.();
          void exitFullscreen();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, standalone, step, screensaver, onStyleChange, onEffectCycle, onClose]);

  const handleClick = (event: React.MouseEvent) => {
    if (standalone) return;
    if (!isFullscreen()) void enterFullscreen();
    const width = window.innerWidth;
    if (event.clientX < width * 0.25) step(-1);
    else if (event.clientX > width * 0.75) step(1);
    else setPlaying((p) => !p);
  };

  if (!open) return null;
  if (!images.length) {
    return (
      <div className={styles.overlay} role="dialog">
        <div className={styles.empty}>No photos to present.</div>
      </div>
    );
  }

  const fitClass = fit === "contain" ? styles.contain : undefined;
  const preset = EFFECTS.find((e) => e.id === effect) ?? EFFECTS[0];
  const isPlaying = remotePlaying !== false && playing;
  const cssVars = {
    "--photo-filter": preset.filter,
    "--photo-texture": preset.texture ?? "none",
    "--photo-texture-opacity": String(preset.textureOpacity ?? 0),
    "--photo-texture-blend": preset.textureBlend ?? "normal",
    "--photo-texture-size": preset.textureSize ?? "240px",
  } as React.CSSProperties;

  const scene = (
    <div className={cx(styles.scene, styles[`scene-${screensaver}`])}>
      <Scene
        style={screensaver}
        images={images}
        wallStrip={wallStrip}
        index={index}
        fitClass={fitClass}
        wallTiles={wallTiles}
        wallParams={activeParams}
        wallSeed={seed}
        imageRatios={imageRatios}
        viewportAspect={viewportAspect}
        speed={speed}
        playing={isPlaying}
      />
    </div>
  );

  if (standalone) {
    return (
      <div className={styles["presentation-root"]} ref={rootRef} style={cssVars}>
        {scene}
      </div>
    );
  }

  const nextImage = images[(index + 1) % images.length];
  const singlePhoto =
    screensaver === "classic" || screensaver === "kenburns" || screensaver === "flipup";

  return (
    <div className={styles["presentation-root"]} ref={rootRef} style={cssVars}>
      <div
        className={styles.overlay}
        role="dialog"
        aria-modal="true"
        aria-label={t("presentation.fullscreenAria")}
        tabIndex={-1}
        onClick={handleClick}
      >
        {scene}
        <div className={styles.texture} />
        {singlePhoto && nextImage ? (
          <img className={styles.preload} src={nextImage.src} alt="" />
        ) : null}
      </div>
    </div>
  );
}
