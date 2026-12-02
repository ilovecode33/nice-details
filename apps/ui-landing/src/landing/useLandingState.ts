import { useEffect, useRef, useState } from "react";
import type { DockNavigationHandle } from "@ilovecode33/ui-types";
import { COMPONENT_GROUPS, componentDemoAnchor } from "../component-groups";
import { installScrollPersistence } from "../scroll-restore";

const DEFAULT_REFERENCE_NAME = "TextInput";

function referencePath(name: string): string {
  return `/reference/${encodeURIComponent(name)}`;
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
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeGroup, setActiveGroup] = useState(COMPONENT_GROUPS[0].id);
  const [heroInView, setHeroInView] = useState(true);
  const dockRef = useRef<DockNavigationHandle>(null);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (referenceName) return;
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
  }, [referenceName]);

  useEffect(() => {
    if (referenceName) return;
    return installScrollPersistence();
  }, [referenceName]);

  useEffect(() => {
    const onPopState = () => setReferenceName(readReferenceFromUrl());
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
    setReferenceName(name);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const selectReference = (name: string) => {
    window.history.replaceState(null, "", referencePath(name));
    setReferenceName(name);
  };

  const closeReference = () => {
    window.history.pushState(null, "", "/");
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
    viewComponentExample,
  };
}
