import { useNavigate } from "react-router-dom";
import {
  ActivityIndicator,
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  useLocale,
} from "@ilovecode33/ui";
import { fetchPostSummaries, type PostSummary } from "../posts";
import { formatDate, useFetchResource, type LoadState } from "../resources";
import { postPath } from "../routes";
import styles from "./PostList.module.css";

function PostListBody({
  state,
  retry,
  locale,
  t,
  onSelectPost,
}: {
  state: LoadState<PostSummary[]>;
  retry: () => void;
  locale: string;
  t: (key: string) => string;
  onSelectPost: (slug: string) => void;
}) {
  if (state.status === "loading") {
    return (
      <div className={styles.statusState}>
        <ActivityIndicator label={t("posts.loading")} />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={styles.postList}>
        <Banner
          tone="danger"
          message={t("posts.loadError")}
          actionLabel={t("posts.retry")}
          onAction={retry}
        />
      </div>
    );
  }

  if (state.data.length === 0) {
    return (
      <div className={styles.postList}>
        <EmptyState title={t("posts.empty")} />
      </div>
    );
  }

  return (
    <div className={styles.postList}>
      {state.data.map((post) => (
        <Card key={post.slug} title={post.title}>
          <div className={styles.postCardBody}>
            <div className={styles.blogPostMeta}>
              <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
              <span className={styles.blogPostReadingTime}>
                {t("article.readTime").replace("{minutes}", String(post.readingMinutes))}
              </span>
            </div>
            <p className={styles.postExcerpt}>{post.excerpt}</p>
            <Button variant="secondary" onClick={() => onSelectPost(post.slug)}>
              {t("posts.read")}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/** Displays published blog post summaries with loading, empty, and error states. */
export function PostList() {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [state, retry] = useFetchResource<PostSummary[]>(
    (signal) => fetchPostSummaries({ signal }),
    "list",
  );

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t("posts.badge")}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t("posts.title")}</h1>
        <p>{t("posts.subtitle")}</p>
      </div>
      <PostListBody
        state={state}
        retry={retry}
        locale={locale}
        t={t}
        onSelectPost={(slug) => navigate(postPath(slug))}
      />
    </article>
  );
}
