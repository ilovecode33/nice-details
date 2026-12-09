import { useEffect, useRef, useState } from "react";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";
import { COMPONENT_GROUPS, componentDemoAnchor } from "../component-groups";
import { installScrollPersistence, removeScrollSpacer } from "../scroll-restore";
import {
  readBackOriginFromWindow,
  readRouteFromWindow,
  referencePath,
  resolveBackTarget,
  ROADMAP_PATH,
  T0_SHOWCASE_PATH,
  type LandingBackOrigin,
  type LandingHistoryState,
  type LandingRoute,
} from "./routing";

export function useLandingState() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [route, setRoute] = useState<LandingRoute>(readRouteFromWindow);
  const [backOrigin, setBackOrigin] = useState<LandingBackOrigin | null>(readBackOriginFromWindow);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeGroup, setActiveGroup] = useState(COMPONENT_GROUPS[0].id);
  const [heroInView, setHeroInView] = useState(true);
  const dockRef = useRef<DockNavigationHandle>(null);
  const heroRef = useRef<HTMLElement>(null);
  const savedScrollRef = useRef<Partial<Record<LandingRoute["kind"], number>>>({});
  const pendingScrollRestoreRef = useRef<LandingRoute["kind"] | null>(null);
  const onSubpage = route.kind !== "gallery";
  const backTarget = resolveBackTarget(route, backOrigin);

  useEffect(() => {
    if (onSubpage) return;
    const onScroll = () => {
      let current = COMPONENT_GROUPS[0].id;
      for (const item of COMPONENT_GROUPS) {
        const section = document.getElementById(`group-${item.id}`);
        if (section && section.getBoundingClientRect().top <= 200) {
          current = item.id;
        }
      }
      setActiveGroup(current);
      const hero = heroRef.current;
      if (hero) setHeroInView(hero.getBoundingClientRect().bottom > window.innerHeight * 0.05);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [onSubpage]);

  useEffect(() => {
    if (onSubpage) {
      removeScrollSpacer();
      return;
    }
    return installScrollPersistence();
  }, [onSubpage, route.kind]);

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromWindow();
      if (next.kind === "roadmap" || next.kind === "t0-showcase") {
        pendingScrollRestoreRef.current = next.kind;
      }
      setRoute(next);
      setBackOrigin(readBackOriginFromWindow());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (pendingScrollRestoreRef.current !== route.kind) return;
    pendingScrollRestoreRef.current = null;
    const savedY = savedScrollRef.current[route.kind];
    if (savedY === undefined) return;

    let frame = 0;
    let attempts = 0;
    const restore = () => {
      window.scrollTo({ top: savedY, behavior: "auto" });
      const reached = Math.abs(window.scrollY - savedY) <= 2;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (reached || maxScroll >= savedY || attempts++ >= 20) return;
      frame = window.requestAnimationFrame(restore);
    };
    frame = window.requestAnimationFrame(restore);
    return () => window.cancelAnimationFrame(frame);
  }, [route]);

  useEffect(() => {
    if (route.kind !== "reference") return;
    const expected = referencePath(route.name);
    if (
      window.location.pathname !== expected ||
      new URLSearchParams(window.location.search).has("reference")
    ) {
      window.history.replaceState(window.history.state, "", expected);
    }
  }, [route]);

  const goToGroup = (id: string) => {
    setActiveGroup(id);
    document.getElementById(`group-${id}`)?.scrollIntoView({ behavior: "smooth" });
  };

  const saveCurrentSubpageScroll = () => {
    if (route.kind === "roadmap" || route.kind === "t0-showcase") {
      savedScrollRef.current[route.kind] = window.scrollY;
    }
  };

  const openReference = (name: string) => {
    saveCurrentSubpageScroll();
    const from: LandingBackOrigin =
      route.kind === "t0-showcase"
        ? { kind: "t0-showcase" }
        : route.kind === "roadmap"
          ? { kind: "roadmap" }
          : { kind: "gallery" };
    const state: LandingHistoryState = { from };
    window.history.pushState(state, "", referencePath(name));
    setRoute({ kind: "reference", name });
    setBackOrigin(from);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const selectReference = (name: string) => {
    // Preserve the existing `from` origin so Back exits Reference in one step.
    const state: LandingHistoryState = backOrigin ? { from: backOrigin } : {};
    window.history.replaceState(state, "", referencePath(name));
    setRoute({ kind: "reference", name });
  };

  const openRoadmap = () => {
    const from: LandingBackOrigin = { kind: "gallery" };
    const state: LandingHistoryState = { from };
    window.history.pushState(state, "", ROADMAP_PATH);
    setRoute({ kind: "roadmap" });
    setBackOrigin(from);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const openT0Showcase = () => {
    saveCurrentSubpageScroll();
    const from: LandingBackOrigin = { kind: "roadmap" };
    const state: LandingHistoryState = { from };
    window.history.pushState(state, "", T0_SHOWCASE_PATH);
    setRoute({ kind: "t0-showcase" });
    setBackOrigin(from);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const goToGallery = () => {
    if (route.kind === "gallery") return;
    if (backOrigin?.kind === "gallery") {
      window.history.back();
      return;
    }
    window.history.pushState(null, "", "/");
    setRoute({ kind: "gallery" });
    setBackOrigin(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const goToRoadmap = () => {
    if (route.kind === "roadmap") return;
    if (backOrigin?.kind === "roadmap") {
      window.history.back();
      return;
    }
    openRoadmap();
  };

  const goToT0Showcase = () => {
    if (route.kind === "t0-showcase") return;
    if (backOrigin?.kind === "t0-showcase") {
      window.history.back();
      return;
    }
    openT0Showcase();
  };

  const goBack = () => {
    if (route.kind === "gallery") return;
    if (backOrigin) {
      window.history.back();
      return;
    }
    if (backTarget?.kind === "roadmap") {
      window.history.pushState(null, "", ROADMAP_PATH);
      setRoute({ kind: "roadmap" });
      setBackOrigin(null);
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    window.history.pushState(null, "", "/");
    setRoute({ kind: "gallery" });
    setBackOrigin(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const viewComponentExample = (name: string) => {
    const anchor = componentDemoAnchor(name);
    window.history.pushState(null, "", `/#${anchor}`);
    setRoute({ kind: "gallery" });
    setBackOrigin(null);
    let attempts = 0;
    const scrollWhenReady = () => {
      const target = document.getElementById(anchor);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (attempts++ < 60) window.setTimeout(scrollWhenReady, 100);
    };
    window.setTimeout(scrollWhenReady, 0);
  };

  return {
    sheetOpen,
    setSheetOpen,
    route,
    backTarget,
    dockCollapsed,
    setDockCollapsed,
    activeGroup,
    heroInView,
    dockRef,
    heroRef,
    goToGroup,
    openReference,
    selectReference,
    openRoadmap,
    openT0Showcase,
    goToGallery,
    goToRoadmap,
    goToT0Showcase,
    goBack,
    viewComponentExample,
  };
}
