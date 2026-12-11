import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { useThemeChrome } from "@ilovecode33/ui";
import { AboutView } from "./components/AboutView";
import { ArticleView } from "./components/ArticleView";
import { PostList } from "./components/PostList";
import { ServicesView } from "./components/ServicesView";
import { SiteNavigation } from "./components/SiteNavigation";
import { ROUTES } from "./routes";
import styles from "./App.module.css";

/**
 * Scroll restoration (routing rule §4): reset to the top on forward
 * navigation (PUSH/REPLACE into a new page). On POP (browser Back/Forward)
 * do nothing so the browser can restore the saved position.
 */
function ScrollRestoration() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === "POP") return;
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, 0);
    }
  }, [pathname, navigationType]);

  return null;
}

/** Root layout and route definitions for the personal blog app. */
export function App() {
  // Keeps browser chrome / page background in sync on runtime theme
  // switches. The head theme-bootstrap script (vite.config.ts) covers
  // first paint; this covers every later switch.
  useThemeChrome();

  return (
    <div className={styles.blogApp}>
      <ScrollRestoration />
      <main className={styles.blogMain}>
        <Routes>
          <Route path={ROUTES.posts} element={<PostList />} />
          <Route path="/posts/:slug" element={<ArticleView />} />
          <Route path={ROUTES.services} element={<ServicesView />} />
          <Route path={ROUTES.about} element={<AboutView />} />
          <Route path="*" element={<Navigate to={ROUTES.posts} replace />} />
        </Routes>
      </main>
      <footer className={styles.blogFooter}>
        <p>© 2026 ilovecode33</p>
      </footer>
      <SiteNavigation />
    </div>
  );
}
