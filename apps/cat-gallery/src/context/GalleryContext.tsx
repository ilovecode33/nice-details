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
import type { GalleryConfig, GalleryImage } from "@ilovecode33/image-gallery-shared";
import {
  fetchConfig,
  addImage,
  uploadImage,
  deleteImage,
  updateImage,
  fetchJobs,
  type JobInfo,
  type UploadJob,
} from "../api";
import { stableOrder } from "../utils/shuffle";
import { appLogger } from "../telemetry";
import { startAutoRefresh, setAutoRefreshBusy, DEPLOY_UPDATE_EVENT } from "../utils/autoRefresh";

interface GalleryContextValue {
  config: GalleryConfig | null;
  images: GalleryImage[];
  /** Stable deterministic order for management console. */
  ordered: GalleryImage[];
  /** Images in uniformly random (Fisher–Yates) order for display. */
  shuffled: GalleryImage[];
  loading: boolean;
  error: string;
  /** Transcode jobs from the jobs table, polled for progress. */
  jobs: JobInfo[];
  /** Average transcode duration from the backend (ms). */
  avgDurationMs: number;
  /** Jobs finished in this browser session (for session-scoped counters). */
  sessionDone: number;
  sessionFailed: number;
  resetSessionStats: () => void;
  /** Incremented on each detected deployment; display uses it to re-layout. */
  deployEpoch: number;
  refresh: () => Promise<void>;
  reshuffle: () => void;
  createImage: (input: {
    src: string;
    title?: string;
    description?: string;
    tags?: string[];
  }) => Promise<void>;
  /** Uploads the file completely and returns immediately with a job id. */
  addUpload: (file: File, tags?: string) => Promise<UploadJob>;
  removeImage: (id: string) => Promise<void>;
  editImage: (id: string, patch: { title?: string; tags?: string[] }) => Promise<void>;
}

const GalleryContext = createContext<GalleryContextValue | null>(null);

export function GalleryProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<GalleryConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Random seed chosen once per session; stable across refreshes so the wall
  // never re-lays-out when photos are added/removed.
  const [shuffleKey, setShuffleKey] = useState(() => Math.floor(Math.random() * 0xffffffff));
  const [jobs, setJobs] = useState<JobInfo[]>([]);
  const [avgDurationMs, setAvgDurationMs] = useState(0);
  const [sessionDone, setSessionDone] = useState(0);
  const [sessionFailed, setSessionFailed] = useState(0);
  const [deployEpoch, setDeployEpoch] = useState(0);
  const pendingRef = useRef(0);
  const prevFinishedRef = useRef<Set<string>>(new Set());

  /**
   * Re-fetch gallery config. `initial=true` only for the very first load,
   * where showing a loading state is fine. Subsequent refreshes (upload done,
   * dedup reuse, deployment update) must NOT toggle `loading` — that would
   * unmount <Presentation> on the display and restart the wall / exit the
   * current position. Data updates flow in as props instead.
   */
  const refresh = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    setError("");
    try {
      setConfig(await fetchConfig());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the gallery.");
      appLogger.error("Failed to load gallery config", e);
    } finally {
      if (initial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(true); // initial load may show a spinner
    const onRefresh = () => void refresh();
    window.addEventListener("gallery:refresh", onRefresh);
    return () => window.removeEventListener("gallery:refresh", onRefresh);
  }, [refresh]);

  // Deployment auto-refresh: poll version.json; on a new build, softly
  // re-fetch data and bump an epoch. The display page uses the epoch to
  // rebuild its wall layout in place (no reload → fullscreen preserved).
  useEffect(() => {
    const stop = startAutoRefresh();
    const onDeploy = () => {
      void refresh();
      setDeployEpoch((n) => n + 1);
    };
    window.addEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
    return () => {
      stop();
      window.removeEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
    };
  }, [refresh]);

  // Never interrupt an active upload / transcode with a deployment refresh.
  useEffect(() => {
    const active = jobs.some((j) => j.status === "pending" || j.status === "processing");
    setAutoRefreshBusy(active);
  }, [jobs]);

  // Poll the jobs table for transcode progress, and refresh the gallery once
  // all previously-seen active jobs have finished (so new images appear).
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const { jobs: list, avgDurationMs: avg } = await fetchJobs();
        if (cancelled) return;
        setJobs(list);
        setAvgDurationMs(avg);

        // Count jobs that transitioned to a finished state since the last poll.
        let newDone = 0;
        let newFailed = 0;
        for (const j of list) {
          if (j.status !== "done" && j.status !== "failed") continue;
          if (prevFinishedRef.current.has(j.id)) continue;
          prevFinishedRef.current.add(j.id);
          if (j.status === "done") {
            newDone++;
            appLogger.info(`Transcode succeeded: ${j.filename}`);
          } else {
            newFailed++;
            appLogger.error(`Transcode failed: ${j.filename} — ${j.error ?? "unknown error"}`);
          }
        }
        if (newDone) setSessionDone((n) => n + newDone);
        if (newFailed) setSessionFailed((n) => n + newFailed);

        const active = list.filter(
          (j) => j.status === "pending" || j.status === "processing",
        ).length;
        if (active < pendingRef.current && active === 0) {
          await refresh();
        }
        pendingRef.current = active;
      } catch {
        // backend may be starting up
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [refresh]);

  const images = config?.images ?? [];

  // Console order: fully deterministic (seed 0) so the grid is identical on
  // every reload. Adding/removing one photo only inserts/removes that row.
  const ordered = useMemo(() => stableOrder(images, 0), [images]);

  // Display order: random per session via a seed that only changes on an
  // explicit reshuffle. Adding/removing a photo keeps all other photos in
  // place (no full reshuffle → no wall flicker).
  const shuffled = useMemo(() => stableOrder(images, shuffleKey), [images, shuffleKey]);
  const reshuffle = useCallback(() => setShuffleKey((k) => k + 1), []);
  const resetSessionStats = useCallback(() => {
    setSessionDone(0);
    setSessionFailed(0);
    prevFinishedRef.current.clear();
  }, []);

  const createImage = useCallback(
    async (input: { src: string; title?: string; description?: string; tags?: string[] }) => {
      await addImage(input);
      await refresh();
    },
    [refresh],
  );

  // Upload is fire-and-forget: send the whole file, get a job id, return.
  // No waiting for transcode — progress is shown from the polled jobs table.
  const addUpload = useCallback(
    async (file: File, tags?: string) => {
      const job = await uploadImage({ file, tags });
      if (job.status === "reused") {
        // Identical bytes already transcode-complete — no new job, just make
        // sure the gallery reflects the reused image.
        appLogger.info(`Upload deduped (reused image ${job.image?.id ?? "?"})`);
        await refresh();
      } else if (job.status === "queued") {
        pendingRef.current += 1;
      }
      // 'already_queued' reuses an in-flight job — no counter bump.
      return job;
    },
    [refresh],
  );

  const removeImage = useCallback(
    async (id: string) => {
      await deleteImage(id);
      await refresh();
    },
    [refresh],
  );

  const editImage = useCallback(
    async (id: string, patch: { title?: string; tags?: string[] }) => {
      await updateImage(id, patch);
      await refresh();
    },
    [refresh],
  );

  const value: GalleryContextValue = {
    config,
    images,
    ordered,
    shuffled,
    loading,
    error,
    jobs,
    avgDurationMs,
    sessionDone,
    sessionFailed,
    resetSessionStats,
    deployEpoch,
    refresh,
    reshuffle,
    createImage,
    addUpload,
    removeImage,
    editImage,
  };

  return <GalleryContext.Provider value={value}>{children}</GalleryContext.Provider>;
}

export function useGallery(): GalleryContextValue {
  const ctx = useContext(GalleryContext);
  if (!ctx) throw new Error("useGallery must be used inside GalleryProvider");
  return ctx;
}
