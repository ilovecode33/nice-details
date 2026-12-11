import { lazy, Suspense, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { GalleryProvider } from "./context/GalleryContext";
import { RoomProvider } from "./context/RoomContext";
import { I18nProvider, useI18n } from "./i18n/I18nContext";
import { ThemeProvider, AccentProvider } from "./ui";
import { DEPLOY_UPDATE_EVENT } from "./utils/autoRefresh";
import { softReload } from "./utils/softReload";
import { appLogger, initTelemetry, rootErrorHandlers } from "./telemetry";
import { isStaticManifestMode } from "./gallerySource";
import "@ilovecode33/ui/styles.css";
import "./main.module.css";

// Route-level code splitting: each page is loaded on demand.
const ShowPage = lazy(() => import("./pages/ShowPage"));
const AdminPage = lazy(() => import("./admin/AdminPage"));

function Loading() {
  const { t } = useI18n();
  return (
    <div style={{ display: "grid", placeItems: "center", height: "100vh", color: "#888" }}>
      {t("common.loading")}
    </div>
  );
}

function App() {
  const location = useLocation();

  // On a new deployment: the fullscreen display swaps JS/CSS in place (keeps
  // fullscreen + the current wall); every other page does a normal reload.
  // GalleryContext still soft-refreshes gallery data in both cases.
  useEffect(() => {
    const onDeploy = () => {
      if (location.pathname === "/show") void softReload();
      else window.location.reload();
    };
    window.addEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
    return () => window.removeEventListener(DEPLOY_UPDATE_EVENT, onDeploy);
  }, [location.pathname]);

  return (
    <ThemeProvider>
      <AccentProvider>
        <I18nProvider>
          <Routes>
            {/* Root is just an entry point: the wall at /show, admin at /admin. */}
            <Route
              path="/"
              element={<Navigate to={isStaticManifestMode() ? "/show" : "/admin"} replace />}
            />
            {/* GalleryProvider (config fetch + jobs/version polling) scopes
                  to the display route only — the admin page talks exclusively
                  to /api/admin/* and must not poll gallery endpoints. */}
            <Route
              path="/show"
              element={
                <GalleryProvider>
                  <RoomProvider role="shower">
                    <Suspense fallback={<Loading />}>
                      <ShowPage />
                    </Suspense>
                  </RoomProvider>
                </GalleryProvider>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<Loading />}>
                  <AdminPage />
                </Suspense>
              }
            />
            {/* The realtime console is gone in the Cloudflare build:
                  /control and the legacy /upload both land on /admin. */}
            <Route path="/control" element={<Navigate to="/admin" replace />} />
            <Route path="/control/*" element={<Navigate to="/admin" replace />} />
            <Route path="/upload" element={<Navigate to="/admin" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </I18nProvider>
      </AccentProvider>
    </ThemeProvider>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");

// On a hot-swap the freshly injected entry script re-runs this whole module.
// Unmount the previous tree first so its intervals / sockets are cleaned up,
// then mount with the new JS. React state is not preserved, but the Photo
// Wall restores its visible queue + offset from sessionStorage.
const globalWithRoot = window as Window & { __galleryRoot?: Root };
globalWithRoot.__galleryRoot?.unmount();

initTelemetry();
appLogger.info(`Frontend started at ${window.location.pathname}`);
globalWithRoot.__galleryRoot = createRoot(root, rootErrorHandlers);
globalWithRoot.__galleryRoot.render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);

// Register the service worker once per page load. It only caches static assets
// and uploads — version.json / index.html / API stay network-only so deploys
// and the in-place hot-swap are never masked by a stale cache.
if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((e) => {
        appLogger.warn("Service worker registration failed", { error: e });
      });
  });
}
