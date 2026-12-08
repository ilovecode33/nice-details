import { useEffect, useRef, useState } from "react";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";
import { COMPONENT_GROUPS, componentDemoAnchor } from "../component-groups";
import { installScrollPersistence } from "../scroll-restore";

const DEFAULT_REFERENCE_NAME = "TextInput";
const ROADMAP_PATH = "/roadmap";

function referencePath(name: string): string {
  return `/reference/${encodeURIComponent(name)}`;
}

function readRoadmapFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  return /^\/roadmap\/?$/.test(window.location.pathname);
}

function readReferenceFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const match = window.location.pathname.match(/^\/reference(?:\/([^/]+))?\/?$/);
  if (match) {
    return match[1] ? decodeURIComponent(match[1]) : DEFAULT_REFERENCE_NAME;
  }
  return new URLSearchParams(window.location.search).get("reference");
}

export function useLandingState() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [referenceName, setReferenceName] = useState(readReferenceFromUrl);
  const [roadmapOpen, setRoadmapOpen] = useState(readRoadmapFromUrl);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeGroup, setActiveGroup] = useState(COMPONENT_GROUPS[0].id);
  const [heroInView, setHeroInView] = useState(true);
  const dockRef = useRef<DockNavigationHandle>(null);
  const heroRef = useRef<HTMLElement>(null);
  const onSubpage = Boolean(referenceName) || roadmapOpen;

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
    if (onSubpage) return;
    return installScrollPersistence();
  }, [onSubpage]);

  useEffect(() => {
    const onPopState = () => {
      setReferenceName(readReferenceFromUrl());
      setRoadmapOpen(readRoadmapFromUrl());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!referenceName) return;
    const expected = referencePath(referenceName);
    if (
      window.location.pathname !== expected ||
      new URLSearchParams(window.location.search).has("reference")
    ) {
      window.history.replaceState(null, "", expected);
    }
  }, [referenceName]);

  const goToGroup = (id: string) => {
    setActiveGroup(id);
    document.getElementById(`group-${id}`)?.scrollIntoView({ behavior: "smooth" });
  };

  const openReference = (name: string) => {
    window.history.pushState(null, "", referencePath(name));
    setRoadmapOpen(false);
    setReferenceName(name);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const selectReference = (name: string) => {
    window.history.replaceState(null, "", referencePath(name));
    setRoadmapOpen(false);
    setReferenceName(name);
  };

  const closeReference = () => {
    window.history.pushState(null, "", "/");
    setReferenceName(null);
    setRoadmapOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const openRoadmap = () => {
    window.history.pushState(null, "", ROADMAP_PATH);
    setReferenceName(null);
    setRoadmapOpen(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const closeRoadmap = () => {
    window.history.pushState(null, "", "/");
    setRoadmapOpen(false);
    setReferenceName(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const viewComponentExample = (name: string) => {
    const anchor = componentDemoAnchor(name);
    window.history.pushState(null, "", `/#${anchor}`);
    setReferenceName(null);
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
    referenceName,
    roadmapOpen,
    dockCollapsed,
    setDockCollapsed,
    activeGroup,
    heroInView,
    dockRef,
    heroRef,
    goToGroup,
    openReference,
    selectReference,
    closeReference,
    openRoadmap,
    closeRoadmap,
    viewComponentExample,
  };
}
