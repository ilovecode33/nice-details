import { useLayoutEffect, useRef, type RefObject } from "react";
import {
  dockScrollDurationMs,
  measureDock,
  morphDurationMs,
  morphEasing,
  prefersReducedMotion,
  type DockGeometry,
} from "./geometry";

/**
 * Runs WAAPI morph transitions on collapse/expand and keeps the active dock item
 * horizontally centred while collapsed.
 */
export function useDockMotion({
  dockRef,
  collapsed,
  activeId,
}: {
  dockRef: RefObject<HTMLDivElement | null>;
  collapsed: boolean;
  activeId: string | undefined;
}) {
  const before = useRef<DockGeometry | null>(null);
  const animations = useRef<{ bar?: Animation; dock?: Animation }>({});

  const captureBeforeCollapseChange = () => {
    const dock = dockRef.current;
    const bar = dock?.closest<HTMLElement>('[data-ui="floating-bar"]');
    before.current = dock && bar ? measureDock(bar, dock) : null;
  };

  useLayoutEffect(() => {
    const dock = dockRef.current;
    const from = before.current;
    before.current = null;

    animations.current.bar?.cancel();
    animations.current.dock?.cancel();
    animations.current.bar = undefined;
    animations.current.dock = undefined;

    if (!dock || !from || prefersReducedMotion()) return;

    const bar = dock.closest<HTMLElement>('[data-ui="floating-bar"]');
    if (!bar) return;

    const probe = bar.cloneNode(true) as HTMLElement;
    probe.style.position = "fixed";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    probe.style.transition = "none";
    document.body.append(probe);
    const target = probe.getBoundingClientRect();
    const probeDock = probe.querySelector<HTMLElement>('[data-ui="dock"]');
    const targetHeight = probeDock?.getBoundingClientRect().height ?? from.height;
    const targetWidth = probeDock?.getBoundingClientRect().width;
    probe.remove();

    const surface = bar.querySelector<HTMLElement>('[class*="ui-floating__surface"]');
    const previous = {
      width: dock.style.width,
      maxWidth: dock.style.maxWidth,
      flex: dock.style.flex,
      overflow: dock.style.overflow,
      surfaceOverflow: surface?.style.overflow ?? "",
    };
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      dock.style.width = previous.width;
      dock.style.maxWidth = previous.maxWidth;
      dock.style.flex = previous.flex;
      dock.style.overflow = previous.overflow;
      if (surface) surface.style.overflow = previous.surfaceOverflow;
    };

    if (targetWidth) {
      dock.style.width = `${targetWidth}px`;
      dock.style.maxWidth = "none";
      dock.style.flex = "0 0 auto";
      if (surface) surface.style.overflow = "hidden";
    }

    const duration = morphDurationMs();
    const easing = morphEasing();

    const barAnimation = bar.animate(
      [
        { left: `${from.left}px`, width: `${from.width}px`, transform: "none" },
        { left: `${target.left}px`, width: `${target.width}px`, transform: "none" },
      ],
      { duration, easing },
    );
    animations.current.bar = barAnimation;
    barAnimation.onfinish = release;
    barAnimation.oncancel = release;

    if (Math.abs(targetHeight - from.height) >= 1) {
      const heightAnimation = dock.animate(
        [{ height: `${from.height}px` }, { height: `${targetHeight}px` }],
        { duration, easing },
      );
      dock.style.overflow = "hidden";
      animations.current.dock = heightAnimation;
      heightAnimation.onfinish = release;
      heightAnimation.oncancel = release;
    }
  }, [collapsed, dockRef]);

  useLayoutEffect(() => {
    if (!collapsed) return;
    const container = dockRef.current;
    if (!container) return;
    const reduced = prefersReducedMotion();
    const tau = Math.max(16, dockScrollDurationMs() / 3);
    const started = performance.now();
    const settleMs = morphDurationMs() + dockScrollDurationMs() + 80;
    let last = started;
    let frame = 0;
    const center = (now: number) => {
      const active = container.querySelector<HTMLElement>('[data-active="true"]');
      if (active) {
        const view = container.getBoundingClientRect();
        const item = active.getBoundingClientRect();
        const delta = item.left + item.width / 2 - (view.left + view.width / 2);
        if (reduced || Math.abs(delta) < 0.5) {
          container.scrollLeft += delta;
        } else {
          const step = Math.min(64, now - last);
          last = now;
          container.scrollLeft += delta * (1 - Math.exp(-step / tau));
        }
      }
      if (now - started < settleMs) frame = requestAnimationFrame(center);
    };
    frame = requestAnimationFrame(center);
    return () => cancelAnimationFrame(frame);
  }, [activeId, collapsed, dockRef]);

  return { captureBeforeCollapseChange };
}
