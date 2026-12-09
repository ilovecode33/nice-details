import { useEffect, useRef, useState, type RefObject } from "react";
import type { ViewportRevealOptions } from "./types";

/**
 * Reveals a below-the-fold lazy section once its container approaches the
 * viewport (via `IntersectionObserver`), falling back eagerly when the API is
 * unavailable or `initialVisible` is true.
 */
export function useViewportReveal<T extends HTMLElement = HTMLDivElement>(
  options: ViewportRevealOptions = {},
): { ref: RefObject<T | null>; visible: boolean } {
  const { rootMargin = "600px", initialVisible = false } = options;
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(initialVisible);

  useEffect(() => {
    if (visible || typeof window === "undefined") return;
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return { ref, visible };
}
