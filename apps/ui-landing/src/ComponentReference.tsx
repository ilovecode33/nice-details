import { useMemo, useState, type MouseEvent } from "react";
import { Badge, Breadcrumb, Button } from "@ilovecode33/ui";
import type { BreadcrumbItem } from "@ilovecode33/ui-types";
import { ArrowLeft } from "lucide-react";
import { LIBRARY_REFERENCE } from "./generated-library-reference";
import type { TranslationKey } from "./i18n";
import { hasComponentDemo } from "./component-groups";
import { COMPONENT_STATUS_META, getComponentStatuses, getComponentTier } from "./component-meta";
import { ROADMAP_PATH, T0_SHOWCASE_PATH, type LandingBackOrigin } from "./landing/routing";
import { hasReferencePreview, ReferencePreview } from "./previews";
import { PropRows } from "./reference/PropRows";
import { ReferenceSidebar } from "./reference/ReferenceSidebar";
import { UsageCode } from "./reference/UsageCode";
import styles from "./ComponentReference.module.css";

type ReferenceEntry = (typeof LIBRARY_REFERENCE)[number];
type Translate = (key: TranslationKey) => string;

export type ComponentReferenceProps = {
  selectedName: string;
  backTarget: LandingBackOrigin;
  t: Translate;
  onBack: () => void;
  onGoToGallery: () => void;
  onGoToRoadmap: () => void;
  onGoToT0Showcase: () => void;
  onSelect: (name: string) => void;
  onViewExample: (name: string) => void;
};

function usageCode(entry: ReferenceEntry): string {
  if (!entry.example) return "";
  if (/^\s*import\s/m.test(entry.example)) return entry.example;
  return `import { ${entry.name} } from '@ilovecode33/ui';\n\n${entry.example}`;
}

export function ComponentReference({
  selectedName,
  backTarget,
  t,
  onBack,
  onGoToGallery,
  onGoToRoadmap,
  onGoToT0Showcase,
  onSelect,
  onViewExample,
}: ComponentReferenceProps) {
  const [search, setSearch] = useState("");
  const selected =
    LIBRARY_REFERENCE.find((entry) => entry.name === selectedName) ?? LIBRARY_REFERENCE[0];
  const visibleEntries = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    return LIBRARY_REFERENCE.filter(
      (entry) => !normalized || entry.name.toLocaleLowerCase().includes(normalized),
    );
  }, [search]);
  const example = usageCode(selected);
  const nativeAttributeKey: Record<NonNullable<ReferenceEntry["nativeElement"]>, TranslationKey> = {
    input: "reference.nativeInput",
    textarea: "reference.nativeTextarea",
    button: "reference.nativeButton",
    html: "reference.nativeHtml",
  };
  const selectEntry = (name: string) => {
    onSelect(name);
    if (window.matchMedia("(max-width: 767px)").matches) {
      document.getElementById("reference-detail")?.scrollIntoView({ behavior: "auto" });
    }
  };

  const handleLinkClick = (action: () => void) => (event: MouseEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    action();
  };

  const breadcrumbs: BreadcrumbItem[] =
    backTarget.kind === "t0-showcase"
      ? [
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
          {
            id: "t0-showcase",
            label: t("nav.t0Showcase"),
            href: T0_SHOWCASE_PATH,
            onClick: handleLinkClick(onGoToT0Showcase),
          },
          { id: "current", label: selected.name },
        ]
      : backTarget.kind === "roadmap"
        ? [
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
            { id: "current", label: selected.name },
          ]
        : [
            {
              id: "gallery",
              label: t("nav.gallery"),
              href: "/",
              onClick: handleLinkClick(onGoToGallery),
            },
            { id: "reference", label: t("nav.reference") },
            { id: "current", label: selected.name },
          ];

  const backLabel =
    backTarget.kind === "t0-showcase"
      ? t("nav.backToT0Showcase")
      : backTarget.kind === "roadmap"
        ? t("nav.backToRoadmap")
        : t("reference.back");

  return (
    <section className={styles["reference"]} aria-labelledby="reference-title">
      <header className={styles["reference__header"]}>
        <div className={styles["reference__nav"]}>
          <Button variant="secondary" size="compact" icon={<ArrowLeft />} onClick={onBack}>
            {backLabel}
          </Button>
          <Breadcrumb label={t("nav.breadcrumb")} items={breadcrumbs} />
        </div>
        <div>
          <h1 id="reference-title">{t("reference.title")}</h1>
          <p>{t("reference.subtitle")}</p>
        </div>
      </header>

      <div className={styles["reference__layout"]}>
        <ReferenceSidebar
          search={search}
          onSearchChange={setSearch}
          visibleEntries={visibleEntries}
          selectedName={selected.name}
          onSelectEntry={selectEntry}
          t={t}
        />

        <article id="reference-detail" className={styles["reference__detail"]}>
          <div className={styles["reference__title-row"]}>
            <div>
              <p className={styles["reference__kind"]}>
                {t(
                  selected.kind === "component" ? "reference.componentKind" : "reference.hookKind",
                )}
              </p>
              <div className={styles["reference__title-heading"]}>
                <h2>{selected.name}</h2>
                {selected.kind === "component" && (
                  <Badge tone="accent">{getComponentTier(selected.name)}</Badge>
                )}
                {selected.kind === "component" &&
                  getComponentStatuses(selected.name).map((status) => {
                    const meta = COMPONENT_STATUS_META[status];
                    return (
                      <Badge key={status} tone={meta.tone}>
                        {`${meta.icon} ${t(meta.labelKey)}`}
                      </Badge>
                    );
                  })}
              </div>
            </div>
            {selected.kind === "component" && hasComponentDemo(selected.name) && (
              <Button variant="secondary" onClick={() => onViewExample(selected.name)}>
                {t("reference.viewExample")}
              </Button>
            )}
          </div>

          {selected.description && (
            <p className={styles["reference__description"]}>{selected.description}</p>
          )}

          {selected.kind === "component" && (
            <section
              className={styles["reference__section"]}
              aria-labelledby="reference-preview-title"
            >
              <h3 id="reference-preview-title" className={styles["reference__preview-heading"]}>
                {t("reference.preview")}
                {hasReferencePreview(selected.name) && (
                  <span className={styles["reference__live-dot"]} aria-hidden="true" />
                )}
              </h3>
              {hasReferencePreview(selected.name) ? (
                <div className={styles["reference__preview"]} data-testid="reference-preview">
                  <ReferencePreview name={selected.name} t={t} />
                </div>
              ) : (
                <div className={styles["reference__preview-note"]}>
                  {hasComponentDemo(selected.name)
                    ? t("reference.previewNote")
                    : t("reference.noUsage")}
                </div>
              )}
            </section>
          )}

          {selected.kind === "component" ? (
            <section
              className={styles["reference__section"]}
              aria-labelledby="reference-props-title"
            >
              <h3 id="reference-props-title">{t("reference.props")}</h3>
              {selected.props.length > 0 ? (
                <PropRows props={selected.props} t={t} />
              ) : (
                <p className={styles["reference__muted"]}>{t("reference.noProps")}</p>
              )}
              {selected.nativeElement && (
                <p className={styles["reference__native"]}>
                  {t(nativeAttributeKey[selected.nativeElement])}
                </p>
              )}
            </section>
          ) : (
            <section
              className={styles["reference__section"]}
              aria-labelledby="reference-parameters-title"
            >
              <h3 id="reference-parameters-title">{t("reference.parameters")}</h3>
              {selected.parameters.length === 0 ? (
                <p className={styles["reference__muted"]}>{t("reference.noProps")}</p>
              ) : (
                selected.parameters.map((parameter) => (
                  <div className={styles["reference__parameter"]} key={parameter.name}>
                    <div className={styles["reference__parameter-heading"]}>
                      <code>{parameter.name}</code>
                      <code className={styles["reference__type"]}>{parameter.type}</code>
                      <span className={styles["reference__prop-state"]}>
                        {parameter.optional ? t("reference.optional") : t("reference.required")}
                      </span>
                    </div>
                    {parameter.description && <p>{parameter.description}</p>}
                    {parameter.options.length > 0 && (
                      <div className={styles["reference__nested-options"]}>
                        <h4>{t("reference.options")}</h4>
                        <PropRows props={parameter.options} t={t} />
                      </div>
                    )}
                  </div>
                ))
              )}
              <p className={styles["reference__returns"]}>
                <span>{t("reference.returns")}</span>
                <code className={styles["reference__type"]}>{selected.returnType}</code>
              </p>
            </section>
          )}

          <section className={styles["reference__section"]} aria-labelledby="reference-usage-title">
            <h3 id="reference-usage-title">{t("reference.usage")}</h3>
            {example ? (
              <UsageCode source={example} />
            ) : (
              <p className={styles["reference__muted"]}>{t("reference.noUsage")}</p>
            )}
          </section>
        </article>
      </div>
    </section>
  );
}
