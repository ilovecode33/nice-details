import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { ActivityIndicator, Badge, Banner, Breadcrumb, Button, useLocale } from "@ilovecode33/ui";
import { fetchAndRenderPost, type RenderedPost } from "../posts";
import { formatDate, useFetchResource } from "../resources";
import { ROUTES } from "../routes";
import styles from "./ArticleView.module.css";

/** Fetches and renders a single Markdown blog post with error recovery and missing-slug redirect. */
export function ArticleView() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const [state, retry] = useFetchResource<RenderedPost | null>(
    (signal) => (slug ? fetchAndRenderPost(slug, { signal }) : Promise.resolve(null)),
    slug ?? "",
  );

  // Back contract (routing rule §2): return through browser history when an
  // in-app origin was recorded, otherwise fall back to the canonical parent.
  const hasOrigin = (location.state as { from?: string } | null)?.from === ROUTES.posts;
  const goBack = () => {
    if (hasOrigin) window.history.back();
    else navigate(ROUTES.posts);
  };

  if (state.status === "loading") {
    return (
      <div className={styles.statusState}>
        <ActivityIndicator label={t("article.loading")} />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={styles.postList}>
        <Banner
          tone="danger"
          message={t("article.loadError")}
          actionLabel={t("posts.retry")}
          onAction={retry}
        />
        <div>
          <Button variant="secondary" onClick={goBack}>
            {t("article.back")}
          </Button>
        </div>
      </div>
    );
  }

  const post = state.data;
  if (!post) return <Navigate to={ROUTES.posts} replace />;

  return (
    <article>
      <Breadcrumb
        label={t("article.breadcrumbLabel")}
        items={[
          {
            id: "posts",
            label: t("nav.posts"),
            href: ROUTES.posts,
            onClick: () => navigate(ROUTES.posts),
          },
          { id: `post-${slug}`, label: post.title },
        ]}
      />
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
