import { Suspense, useCallback, useEffect, useRef } from "react";
import { lazyWithPreload, useIdlePreload, useViewportReveal } from "@ilovecode33/app-updates";
import type { ComponentDetailsProps } from "./component-details";
import {
  initialDetailsHeight,
  initialScrollY,
  restoreScrollPosition,
  saveDetailsHeight,
} from "./scroll-restore";

/**
 * The component-detail demos pull in most of the UI library, so they stay out
 * of the first paint. The hero renders synchronously; this chunk is warmed
 * during idle time and mounted only once the detail section is near the view.
 */
export const ComponentDetails = lazyWithPreload(
  () => import("./component-details"),
  (module) => module.ComponentDetails,
);

/**
 * Reserves the section's space and keeps the `details` anchor available to the
 * hero CTA before the real module has loaded. The cached height from the last
 * render keeps a reload from collapsing the page while the chunk downloads.
 * Hidden from assistive technology because it conveys no information of its own.
 */
function ComponentDetailsPlaceholder() {
  return (
    <div
      id="details"
      aria-hidden="true"
      style={{ minHeight: initialDetailsHeight ? `${initialDetailsHeight}px` : "60vh" }}
    />
  );
}

export function LazyComponentDetails(props: ComponentDetailsProps) {
  const observerRef = useRef<ResizeObserver | null>(null);
  const restoredRef = useRef(false);
  // A deep saved position means the observer would never fire on reload, so
  // load the chunk immediately. A fresh visit keeps the hero-first behavior.
  const { ref, visible } = useViewportReveal({
    rootMargin: "600px",
    initialVisible: initialScrollY > 0,
  });

  useIdlePreload([ComponentDetails], { timeout: 1200 });

  // Called by ComponentDetails after it mounts: cache the real height (and
  // keep it fresh on layout changes), then restore the saved position once.
  const handleReady = useCallback(() => {
    if (typeof window === "undefined") return;

    const measure = () => {
      const section = document.getElementById("details");
      if (section) saveDetailsHeight(section.getBoundingClientRect().height);
    };

    measure();

    const section = document.getElementById("details");
    if (section && typeof ResizeObserver !== "undefined") {
      observerRef.current?.disconnect();
      const observer = new ResizeObserver(measure);
      observer.observe(section);
      observerRef.current = observer;
    }

    if (!restoredRef.current) {
      restoredRef.current = true;
      if (initialScrollY > 0) restoreScrollPosition(initialScrollY);
    }
  }, []);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return (
    <div ref={ref}>
      {visible ? (
        <Suspense fallback={<ComponentDetailsPlaceholder />}>
          <ComponentDetails {...props} onReady={handleReady} />
        </Suspense>
      ) : (
        <ComponentDetailsPlaceholder />
      )}
    </div>
  );
}
