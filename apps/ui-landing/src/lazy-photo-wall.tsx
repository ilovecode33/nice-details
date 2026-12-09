import { Suspense } from "react";
import { lazyWithPreload, useIdlePreload, useViewportReveal } from "@ilovecode33/app-updates";
import { Skeleton } from "@ilovecode33/ui";

/**
 * The Photo Wall demo pulls in the full renderer and its styles, making it by
 * far the heaviest chunk on the landing page. Keep it out of the first load.
 */
export const PhotoWallDemo = lazyWithPreload(
  () => import("./photo-wall-demo"),
  (module) => module.PhotoWallDemo,
);

/**
 * Mirrors the demo's layout (hint, square stage, controls) so the reserved
 * space matches what replaces it. Hidden from assistive technology because it
 * conveys no information and is only here to prevent layout shift.
 */
function PhotoWallPlaceholder() {
  return (
    <div className="pw-demo" aria-hidden="true">
      <Skeleton width="35%" />
      <div className="pw-demo__stage">
        <Skeleton width="100%" height="100%" />
      </div>
      <div className="pw-demo__controls">
        <Skeleton width="100%" />
        <Skeleton width="100%" />
        <Skeleton width="100%" />
      </div>
    </div>
  );
}

export function LazyPhotoWallDemo() {
  const { ref, visible } = useViewportReveal({ rootMargin: "600px" });
  useIdlePreload([PhotoWallDemo], { timeout: 1200 });

  return (
    <div ref={ref}>
      {visible ? (
        <Suspense fallback={<PhotoWallPlaceholder />}>
          <PhotoWallDemo />
        </Suspense>
      ) : (
        <PhotoWallPlaceholder />
      )}
    </div>
  );
}
