import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { GalleryImage } from "@ilovecode33/image-gallery-r2";
import { r2Source } from "../gallerySource";
import { stableOrder } from "../utils/shuffle";
import { appLogger } from "../telemetry";
import { clampSpeed, SPEED_DEFAULT } from "../utils/speed";
import { startAutoRefresh, DEPLOY_UPDATE_EVENT } from "../utils/autoRefresh";

/**
 * Gallery data for the display wall — deliberately minimal for the static
 * Cloudflare deployment: load the D1-generated manifest once (via the
 * image-gallery-r2 source), shuffle deterministically per session, and
 * refetch when a new deployment is detected. All realtime-era machinery
 * (jobs polling, upload queue stats, mutations) lived with the retired
 * Rust-console pages and was removed with them; management talks to
 * /api/admin/* directly from the admin page.
 */
interface GalleryContextValue {
  images: GalleryImage[];
  /** Images in uniformly random (Fisher–Yates) order for display. */
  shuffled: GalleryImage[];
  loading: boolean;
  /** Server-side playback speed setting from the manifest (admin-controlled). */
  speed: number;
}

const GalleryContext = createContext<GalleryContextValue | null>(null);

export function GalleryProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [speed, setSpeed] = useState(SPEED_DEFAULT);
  const [loading, setLoading] = useState(true);
  // Random seed chosen once per session; stable across refreshes so the wall
  // never re-lays-out when the manifest refetches.
  const [shuffleKey] = useState(() => Math.floor(Math.random() * 0xffffffff));
  const initialRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      if (!r2Source) throw new Error("Gallery manifest source is not configured");
      const config = await r2Source.fetchConfig();
      setImages(config.images);
      setSpeed(config.speed !== undefined ? clampSpeed(config.speed) : SPEED_DEFAULT);
    } catch (e) {
      appLogger.error("Failed to load gallery manifest", e);
    } finally {
      if (initialRef.current) {
        initialRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Deployment auto-refresh: poll version.json; on a new build, softly
  // re-fetch the manifest (the display page hot-swaps JS in place).
  useEffect(() => {
    const stop = startAutoRefresh();
    const onDeploy = () => void refresh();
    window.addEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
    return () => {
      stop();
      window.removeEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
    };
  }, [refresh]);

  const shuffled = useMemo(() => stableOrder(images, shuffleKey), [images, shuffleKey]);

  const value = useMemo<GalleryContextValue>(
    () => ({ images, shuffled, loading, speed }),
    [images, shuffled, loading, speed],
  );

  return <GalleryContext.Provider value={value}>{children}</GalleryContext.Provider>;
}

export function useGallery(): GalleryContextValue {
  const ctx = useContext(GalleryContext);
  if (!ctx) throw new Error("useGallery must be used inside GalleryProvider");
  return ctx;
}
