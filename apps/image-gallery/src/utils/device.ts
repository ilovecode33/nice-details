import { useEffect, useState } from "react";

/**
 * Device detection for choosing the right upload UI.
 *
 * Uses capability queries rather than the User-Agent string:
 *  - `(pointer: coarse)` → touch device (phone / tablet)
 *  - `(max-width: 760px)` → narrow window (phone, or a small desktop window)
 *
 * Either one is enough to prefer the phone-friendly page. A tablet in
 * landscape still has a coarse pointer, so it gets the right experience.
 */
function detectMobile(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches ||
    window.matchMedia("(max-width: 760px)").matches
  );
}

export function useIsMobile(): boolean {
  const [isMobile, setMobile] = useState(detectMobile);
  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const narrow = window.matchMedia("(max-width: 760px)");
    const update = () => setMobile(coarse.matches || narrow.matches);
    coarse.addEventListener("change", update);
    narrow.addEventListener("change", update);
    update();
    return () => {
      coarse.removeEventListener("change", update);
      narrow.removeEventListener("change", update);
    };
  }, []);
  return isMobile;
}

export function isMobileDevice(): boolean {
  return detectMobile();
}
