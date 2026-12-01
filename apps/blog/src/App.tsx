import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AccentSwitcher,
  Badge,
  Button,
  Card,
  DockNavigation,
  Select,
  ThemeSwitcher,
  useLocale,
} from "@ilovecode33/ui";
import { LOCALES, LOCALE_NAMES } from "./i18n";
import { POSTS, findPost, type Post } from "./posts";
import { resolveServices } from "./services";
import styles from "./app.module.css";

const APP_VERSION = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";

const ROUTES = {
  posts: "/",
  services: "/services",
  about: "/about",
} as const;

const postPath = (slug: string) => `/posts/${slug}`;

type RouteId = keyof typeof ROUTES;
const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];

const LINKS: Array<{ id: RouteId; labelKey: string }> = [
  { id: "posts", labelKey: "nav.posts" },
  { id: "services", labelKey: "nav.services" },
  { id: "about", labelKey: "nav.about" },
];

function routeIdFromPath(path: string): RouteId {
  if (path.startsWith("/posts/")) return "posts";
  return ROUTE_IDS.find((id) => ROUTES[id] === path) ?? "posts";
}

function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

function SiteNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLocale();
  const activeId = routeIdFromPath(pathname);

  return (
    <div className={styles.bottomBar}>
      <DockNavigation
        className={styles.dock}
        label={t("nav.label")}
        items={LINKS.map((link) => ({
          id: link.id,
          label: t(link.labelKey),
          href: ROUTES[link.id],
        }))}
        activeId={activeId}
        collapsible={false}
        onSelect={(id, event) => {
          event?.preventDefault();
          navigate(ROUTES[id as RouteId]);
        }}
      />
    </div>
  );
}

function PostList() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();

  return (
    <div className={styles.postList}>
      {POSTS.map((post) => (
        <Card key={post.slug} title={post.title}>
          <div className={styles.postCardBody}>
            <div className={styles.blogPostMeta}>
              <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
              <span className={styles.blogPostReadingTime}>
                {t("article.readTime").replace("{minutes}", String(post.readingMinutes))}
              </span>
            </div>
            <p className={styles.postExcerpt}>{post.excerpt}</p>
            <Button variant="secondary" onClick={() => navigate(postPath(post.slug))}>
              {t("posts.read")}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Article() {
  const { locale, t } = useLocale();
  const { slug } = useParams();
  const post = findPost(slug);

  if (!post) return <Navigate to={ROUTES.posts} replace />;

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
        <Badge tone="accent">{t("article.formatBadge")}</Badge>
        <span className={styles.blogPostReadingTime}>
          {t("article.readTime").replace("{minutes}", String(post.readingMinutes))}
        </span>
      </div>
      <div
        className={styles.blogPostContent}
        aria-label={t("article.contentLabel")}
        // md-render escapes raw HTML and unsafe URLs before this is injected.
        dangerouslySetInnerHTML={{ __html: post.html }}
      />
    </article>
  );
}

function About() {
  const { locale, setLocale, t } = useLocale();
  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t("about.badge")}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t("about.title")}</h1>
        <p>{t("about.body")}</p>
      </div>
      <div className={styles.aboutCards}>
        <Card className={styles.settingsCard} title={t("preferences.title")}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("language.label")}</span>
              <div className={styles.settingsControl}>
                <Select
                  className={styles.settingsSelect}
                  aria-label={t("language.label")}
                  value={locale}
                  onChange={(event) => setLocale(event.target.value)}
                  options={LOCALES.map((value) => ({
                    value,
                    label: LOCALE_NAMES[value],
                  }))}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("theme.group")}</span>
              <div className={styles.settingsControl}>
                <ThemeSwitcher
                  labels={{
                    group: t("theme.group"),
                    system: t("theme.system"),
                    light: t("theme.light"),
                    dark: t("theme.dark"),
                  }}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("accent.group")}</span>
              <div className={styles.settingsControl}>
                <AccentSwitcher
                  labels={{
                    group: t("accent.group"),
                    warmth: t("accent.warmth"),
                    serenity: t("accent.serenity"),
                    growth: t("accent.growth"),
                    gentle: t("accent.gentle"),
                    vitality: t("accent.vitality"),
                  }}
                />
              </div>
            </div>
          </div>
        </Card>
        <Card className={styles.settingsCard} title={t("about.infoTitle")}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t("about.version")}</span>
              <span className={styles.version}>{`v${APP_VERSION}`}</span>
            </div>
          </div>
        </Card>
      </div>
    </article>
  );
}

function Services() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const services = resolveServices();

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t("services.badge")}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t("services.title")}</h1>
        <p>{t("services.subtitle")}</p>
        <ul className={styles.serviceList}>
          {services.map((s) => {
            const internal = s.url.startsWith("/");
            return (
              <li key={s.id}>
                <a
                  className={styles.serviceCard}
                  href={s.url}
                  {...(internal
                    ? {
                        onClick: (event) => {
                          event.preventDefault();
                          navigate(s.url);
                        },
                      }
                    : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  <span className={styles.serviceCardTitle}>
                    {t(s.titleKey)}
                    <span aria-hidden="true">→</span>
                  </span>
                  <span className={styles.serviceCardSummary}>{t(s.summaryKey)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

export function App() {
  return (
    <div className={styles.blogApp}>
      <main className={styles.blogMain}>
        <Routes>
          <Route path={ROUTES.posts} element={<PostList />} />
          <Route path="/posts/:slug" element={<Article />} />
          <Route path={ROUTES.services} element={<Services />} />
          <Route path={ROUTES.about} element={<About />} />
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
