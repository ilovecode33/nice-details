import { useState, type MouseEvent } from "react";
import { Badge, Breadcrumb, Button, Card, Chip } from "@ilovecode33/ui";
import { ArrowLeft, ArrowUpRight, BookOpen } from "lucide-react";
import type { Translate, TranslationKey } from "../i18n";
import { ROADMAP_PATH } from "../landing/routing";
import { hasReferencePreview, ReferencePreview } from "../previews";
import styles from "./T0ShowcasePage.module.css";

type T0Category = "all" | "forms" | "selection" | "navigation" | "overlays" | "feedback";

interface T0PreviewItem {
  readonly name: string;
  readonly category: Exclude<T0Category, "all">;
}

const ALL_T0_PREVIEW_ITEMS: readonly T0PreviewItem[] = [
  { name: "Button", category: "forms" },
  { name: "FormField", category: "forms" },
  { name: "TextInput", category: "forms" },
  { name: "TextArea", category: "forms" },
  { name: "NumberField", category: "forms" },
  { name: "DatePicker", category: "forms" },
  { name: "DateRangePicker", category: "forms" },
  { name: "SearchBar", category: "forms" },
  { name: "Segmented", category: "selection" },
  { name: "Switch", category: "selection" },
  { name: "Select", category: "selection" },
  { name: "Checkbox", category: "selection" },
  { name: "RadioGroup", category: "selection" },
  { name: "Breadcrumb", category: "navigation" },
  { name: "Disclosure", category: "navigation" },
  { name: "Banner", category: "feedback" },
  { name: "Toast", category: "feedback" },
  { name: "Sheet", category: "overlays" },
  { name: "AlertDialog", category: "overlays" },
];

const T0_PREVIEW_ITEMS = ALL_T0_PREVIEW_ITEMS.filter((item) => hasReferencePreview(item.name));

const CATEGORIES: readonly { id: T0Category; labelKey: TranslationKey }[] = [
  { id: "all", labelKey: "settings.all" },
  { id: "forms", labelKey: "toc.forms" },
  { id: "selection", labelKey: "toc.selection" },
  { id: "navigation", labelKey: "toc.navigation" },
  { id: "feedback", labelKey: "toc.feedback" },
  { id: "overlays", labelKey: "toc.overlays" },
];

export interface T0ShowcasePageProps {
  t: Translate;
  onBack: () => void;
  onGoToGallery: () => void;
  onGoToRoadmap: () => void;
  onOpenReference: (name: string) => void;
}

/** Dedicated `/roadmap/t0` page presenting interactive live previews of ready T0 components. */
export function T0ShowcasePage({
  t,
  onBack,
  onGoToGallery,
  onGoToRoadmap,
  onOpenReference,
}: T0ShowcasePageProps) {
  const [category, setCategory] = useState<T0Category>("all");

  const visibleItems =
    category === "all"
      ? T0_PREVIEW_ITEMS
      : T0_PREVIEW_ITEMS.filter((item) => item.category === category);

  const handleLinkClick = (action: () => void) => (event: MouseEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    action();
  };

  return (
    <article className={styles.page} aria-labelledby="roadmap-t0-showcase-title">
      <div className={styles.topbar}>
        <div className={styles.topbarNav}>
          <Button variant="secondary" size="compact" icon={<ArrowLeft />} onClick={onBack}>
            {t("nav.backToRoadmap")}
          </Button>
          <Breadcrumb
            label={t("nav.breadcrumb")}
            items={[
              {
                id: "gallery",
                label: t("nav.gallery"),
                href: "/",
                onClick: handleLinkClick(onGoToGallery),
              },
              {
                id: "roadmap",
                label: t("nav.roadmap"),
                href: ROADMAP_PATH,
                onClick: handleLinkClick(onGoToRoadmap),
              },
              { id: "t0-showcase", label: t("nav.t0Showcase") },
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

      <header className={styles.header}>
        <div>
          <h1 id="roadmap-t0-showcase-title" className={styles.title}>
            {t("roadmap.t0ShowcaseTitle")}
          </h1>
          <p className={styles.subtitle}>{t("roadmap.t0ShowcaseSubtitle")}</p>
        </div>
        <Badge tone="accent">{`${visibleItems.length} T0`}</Badge>
      </header>

      <div className={styles.filters} role="group" aria-label={t("roadmap.t0ShowcaseTitle")}>
        {CATEGORIES.map((item) => (
          <Chip key={item.id} selected={category === item.id} onClick={() => setCategory(item.id)}>
            {t(item.labelKey)}
          </Chip>
        ))}
      </div>

      <div className={styles.grid} data-testid="roadmap-t0-showcase">
        {visibleItems.map((item) => (
          <Card
            key={item.name}
            title={item.name}
            actions={
              <Button
                variant="plain"
                size="compact"
                icon={<ArrowUpRight />}
                onClick={() => onOpenReference(item.name)}
              >
                {t("roadmap.openReference")}
              </Button>
            }
          >
            <div className={styles.previewBody}>
              <ReferencePreview name={item.name} t={t} />
            </div>
          </Card>
        ))}
      </div>
    </article>
  );
}
