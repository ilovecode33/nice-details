import { Navigate, Route, Routes } from "react-router-dom";
import { AboutView } from "./components/AboutView";
import { ArticleView } from "./components/ArticleView";
import { PostList } from "./components/PostList";
import { ServicesView } from "./components/ServicesView";
import { SiteNavigation } from "./components/SiteNavigation";
import { ROUTES } from "./routes";
import styles from "./app.module.css";

/** Root layout and route definitions for the personal blog app. */
export function App() {
  return (
    <div className={styles.blogApp}>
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
