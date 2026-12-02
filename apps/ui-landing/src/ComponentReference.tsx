import { useMemo, useState } from "react";
import { Button } from "@ilovecode33/ui";
import { LIBRARY_REFERENCE } from "./generated-library-reference";
import type { TranslationKey } from "./i18n";
import { hasComponentDemo } from "./component-groups";
import { hasReferencePreview, ReferencePreview } from "./previews";
import { PropRows } from "./reference/PropRows";
import { ReferenceSidebar } from "./reference/ReferenceSidebar";
import { UsageCode } from "./reference/UsageCode";
import styles from "./ComponentReference.module.css";

type ReferenceEntry = (typeof LIBRARY_REFERENCE)[number];
type Translate = (key: TranslationKey) => string;

export type ComponentReferenceProps = {
  selectedName: string;
  t: Translate;
  onClose: () => void;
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
  t,
  onClose,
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

  return (
    <section className={styles["reference"]} aria-labelledby="reference-title">
      <header className={styles["reference__header"]}>
        <Button variant="plain" onClick={onClose}>
          {t("reference.back")}
        </Button>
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
              <h2>{selected.name}</h2>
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
              <h3 id="reference-preview-title">{t("reference.preview")}</h3>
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
