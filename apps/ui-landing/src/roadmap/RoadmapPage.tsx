import { useMemo, type MouseEvent } from "react";
import { renderMarkdownDocument } from "@ilovecode33/md-render";
import { Badge, Breadcrumb, Button, useLocale } from "@ilovecode33/ui";
import { ArrowLeft, BookOpen } from "lucide-react";
import type { Locale, Translate } from "../i18n";
import roadmapDe from "./roadmap.de.md";
import roadmapEn from "./roadmap.en.md";
import roadmapZhTw from "./roadmap.zh-TW.md";
import styles from "./RoadmapPage.module.css";

const ROADMAP_BY_LOCALE: Record<Locale, string> = {
  en: roadmapEn,
  "zh-TW": roadmapZhTw,
  de: roadmapDe,
};

export interface RoadmapPageProps {
  t: Translate;
  onBack: () => void;
  onGoToGallery: () => void;
  onOpenT0Showcase: () => void;
  onOpenReference: (name: string) => void;
}

/** Renders the localized T0/T1/T2 component library roadmap through `@ilovecode33/md-render`. */
export function RoadmapPage({
  t,
  onBack,
  onGoToGallery,
  onOpenT0Showcase,
  onOpenReference,
}: RoadmapPageProps) {
  const { locale } = useLocale();
  const source = ROADMAP_BY_LOCALE[locale as Locale] ?? roadmapEn;

  const doc = useMemo(() => renderMarkdownDocument(source), [source]);
  const sectionHeadings = useMemo(
    () => doc.headings.filter((heading) => heading.level === 2),
    [doc.headings],
  );

  function handleContentClick(event: MouseEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href) return;
    if (/^\/roadmap\/t0\/?$/.test(href)) {
      event.preventDefault();
      onOpenT0Showcase();
      return;
    }
    const match = href.match(/^\/reference\/([^/?#]+)$/);
    if (!match) return;
    event.preventDefault();
    onOpenReference(decodeURIComponent(match[1]));
  }

  function handleGalleryLink(event: MouseEvent<HTMLElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onGoToGallery();
  }

  return (
    <article className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.topbarNav}>
          <Button variant="secondary" size="compact" icon={<ArrowLeft />} onClick={onBack}>
            {t("reference.back")}
          </Button>
          <Breadcrumb
            label={t("nav.breadcrumb")}
            items={[
              {
                id: "gallery",
                label: t("nav.gallery"),
                href: "/",
                onClick: handleGalleryLink,
              },
              { id: "roadmap", label: t("nav.roadmap") },
            ]}
          />
        </div>
        <Button
          variant="plain"
          size="compact"
          icon={<BookOpen />}
          onClick={() => onOpenReference("Button")}
        >
          {t("hero.ctaReference")}
        </Button>
      </div>

      <div className={styles.meta}>
        <Badge tone="accent">{t("roadmap.badge")}</Badge>
      </div>

      {sectionHeadings.length > 0 && (
        <nav className={styles.toc} aria-label={t("roadmap.tocLabel")}>
          {sectionHeadings.map((heading) => (
            <button
              key={heading.id}
              type="button"
              className={styles.tocButton}
              onClick={() =>
                document.getElementById(heading.id)?.scrollIntoView({ behavior: "smooth" })
              }
            >
              {heading.text}
            </button>
          ))}
        </nav>
      )}

      <div
        className={styles.content}
        aria-label={t("roadmap.contentLabel")}
        onClick={handleContentClick}
        // md-render escapes raw HTML and unsafe URLs before rendering.
        dangerouslySetInnerHTML={{ __html: doc.html }}
      />
    </article>
  );
}
