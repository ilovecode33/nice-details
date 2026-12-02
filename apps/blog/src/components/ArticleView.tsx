import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ActivityIndicator, Badge, Banner, Button, useLocale } from "@ilovecode33/ui";
import { fetchAndRenderPost, type RenderedPost } from "../posts";
import { formatDate, useFetchResource } from "../resources";
import { ROUTES } from "../routes";
import styles from "./ArticleView.module.css";

/** Fetches and renders a single Markdown blog post with error recovery and missing-slug redirect. */
export function ArticleView() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const { slug } = useParams();
  const [state, retry] = useFetchResource<RenderedPost | null>(
    (signal) => (slug ? fetchAndRenderPost(slug, { signal }) : Promise.resolve(null)),
    slug ?? "",
  );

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
          <Button variant="secondary" onClick={() => navigate(ROUTES.posts)}>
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
