import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { lazyWithPreload, useIdlePreload } from "@ilovecode33/app-updates";
import { Button, DockNavigation, Sheet, UIFoundation, useLocale } from "@ilovecode33/ui";
import "./app.css";
import { DICTIONARIES } from "./i18n";
import { COMPONENT_GROUPS } from "./component-groups";
import { ComponentDetails, LazyComponentDetails } from "./lazy-component-details";
import { PhotoWallDemo } from "./lazy-photo-wall";
import { registerServiceWorker } from "./register-sw";
import type { ComponentReferenceProps } from "./ComponentReference";
import { HeroSection } from "./landing/HeroSection";
import { useLandingState } from "./landing/useLandingState";
import { initTelemetry, rootErrorHandlers } from "./telemetry";

initTelemetry();
if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

registerServiceWorker();

const ComponentReference = lazyWithPreload(
  () => import("./ComponentReference"),
  (module) => module.ComponentReference,
);
const RoadmapPage = lazyWithPreload(
  () => import("./roadmap/RoadmapPage"),
  (module) => module.RoadmapPage,
);
const T0ShowcasePage = lazyWithPreload(
  () => import("./roadmap/T0ShowcasePage"),
  (module) => module.T0ShowcasePage,
);

const IDLE_PRELOAD_TARGETS = [
  ComponentDetails,
  RoadmapPage,
  T0ShowcasePage,
  ComponentReference,
  PhotoWallDemo,
] as const;

function App() {
  const { t } = useLocale();
  useIdlePreload(IDLE_PRELOAD_TARGETS, { concurrency: 2, timeout: 1200 });
  const {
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
  } = useLandingState();

  return (
    <>
      <main
        id="top"
        className={
          route.kind === "gallery"
            ? "landing__container landing__container--gallery"
            : "landing__container"
        }
      >
        {route.kind === "reference" ? (
          <Suspense
            fallback={
              <div className="landing__section" aria-busy="true">
                {t("reference.title")}
              </div>
            }
          >
            <ComponentReference
              selectedName={route.name}
              backTarget={backTarget ?? { kind: "gallery" }}
              t={t as ComponentReferenceProps["t"]}
              onBack={goBack}
              onGoToGallery={goToGallery}
              onGoToRoadmap={goToRoadmap}
              onGoToT0Showcase={goToT0Showcase}
              onSelect={selectReference}
              onViewExample={viewComponentExample}
            />
          </Suspense>
        ) : route.kind === "t0-showcase" ? (
          <Suspense
            fallback={
              <div className="landing__section" aria-busy="true">
                {t("roadmap.t0ShowcaseTitle")}
              </div>
            }
          >
            <T0ShowcasePage
              t={t as ComponentReferenceProps["t"]}
              onBack={goBack}
              onGoToGallery={goToGallery}
              onGoToRoadmap={goToRoadmap}
              onOpenReference={openReference}
            />
          </Suspense>
        ) : route.kind === "roadmap" ? (
          <Suspense
            fallback={
              <div className="landing__section" aria-busy="true">
                {t("roadmap.title")}
              </div>
            }
          >
            <RoadmapPage
              t={t as ComponentReferenceProps["t"]}
              onBack={goBack}
              onGoToGallery={goToGallery}
              onOpenT0Showcase={openT0Showcase}
              onOpenReference={openReference}
            />
          </Suspense>
        ) : (
          <>
            <HeroSection
              heroRef={heroRef}
              onOpenIntro={() => setSheetOpen(true)}
              onOpenReference={openReference}
              onOpenRoadmap={openRoadmap}
            />
            <LazyComponentDetails
              onOpenIntro={() => setSheetOpen(true)}
              onOpenReference={openReference}
              dockRef={dockRef}
              dockCollapsed={dockCollapsed}
            />
          </>
        )}
      </main>

      {route.kind === "gallery" && !heroInView && (
        <DockNavigation
          ref={dockRef}
          label={t("floating.footer")}
          items={COMPONENT_GROUPS.map((item) => ({
            id: item.id,
            label: t(item.title),
          }))}
          activeId={activeGroup}
          onSelect={goToGroup}
          collapsed={dockCollapsed}
          onCollapsedChange={setDockCollapsed}
          collapseLabel={t("floating.hideDemo")}
          expandLabel={t("floating.openDemo")}
        />
      )}

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t("intro.title")}>
        <div data-ui="stack stack--md">
          <p>{t("intro.body")}</p>
          <Button variant="primary" block haloPortal onClick={() => setSheetOpen(false)}>
            {t("intro.gotIt")}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

createRoot(document.getElementById("root")!, rootErrorHandlers).render(
  <StrictMode>
    <UIFoundation dictionaries={DICTIONARIES} localeStorageKey="ui-landing.locale">
      <App />
    </UIFoundation>
  </StrictMode>,
);
