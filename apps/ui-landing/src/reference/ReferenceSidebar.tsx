import { TextInput } from "@ilovecode33/ui";
import {
  COMPONENT_STATUS_META,
  COMPONENT_TIERS,
  getComponentStatuses,
  getComponentTier,
} from "../component-meta";
import type { LibraryReferenceEntry } from "../generated-library-reference";
import type { TranslationKey } from "../i18n";
import { hasReferencePreview } from "../previews";
import styles from "../ComponentReference.module.css";

type Translate = (key: TranslationKey) => string;

function renderItem(
  entry: LibraryReferenceEntry,
  selectedName: string,
  onSelectEntry: (name: string) => void,
  t: Translate,
) {
  const statuses = entry.kind === "component" ? getComponentStatuses(entry.name) : [];
  const tier = entry.kind === "component" ? getComponentTier(entry.name) : null;
  const statusIcons = statuses.map((s) => COMPONENT_STATUS_META[s].icon).join("");
  const statusAria = statuses.map((s) => t(COMPONENT_STATUS_META[s].labelKey)).join(", ");

  return (
    <button
      className={styles["reference__item"]}
      type="button"
      key={entry.name}
      aria-current={entry.name === selectedName ? "page" : undefined}
      onClick={() => onSelectEntry(entry.name)}
    >
      <span className={styles["reference__item-name"]}>
        <span>{entry.name}</span>
        {statusIcons && (
          <span
            className={styles["reference__item-status"]}
            title={statusAria}
            aria-label={statusAria}
          >
            {statusIcons}
          </span>
        )}
      </span>
      <span aria-hidden="true">{tier ?? "ƒ"}</span>
    </button>
  );
}

export function ReferenceSidebar({
  search,
  onSearchChange,
  visibleEntries,
  selectedName,
  onSelectEntry,
  t,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  visibleEntries: readonly LibraryReferenceEntry[];
  selectedName: string;
  onSelectEntry: (name: string) => void;
  t: Translate;
}) {
  const componentEntries = visibleEntries.filter((entry) => entry.kind === "component");
  const hookEntries = visibleEntries.filter((entry) => entry.kind === "hook");

  return (
    <aside className={styles["reference__browser"]} aria-label={t("reference.search")}>
      <TextInput
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={t("reference.search")}
        aria-label={t("reference.search")}
      />
      {componentEntries.length > 0 && (
        <div className={styles["reference__group"]}>
          <h2>{t("reference.components")}</h2>
          <nav aria-label={t("reference.components")}>
            {COMPONENT_TIERS.map((tier) => {
              const tierEntries = componentEntries
                .filter((entry) => getComponentTier(entry.name) === tier)
                .sort((a, b) => a.name.localeCompare(b.name));
              if (!tierEntries.length) return null;
              const withPreview = tierEntries.filter((entry) => hasReferencePreview(entry.name));
              const withoutPreview = tierEntries.filter(
                (entry) => !hasReferencePreview(entry.name),
              );
              return (
                <div className={styles["reference__tier-section"]} key={tier}>
                  <p className={styles["reference__tier-label"]}>{tier}</p>
                  {withPreview.map((entry) => renderItem(entry, selectedName, onSelectEntry, t))}
                  {withoutPreview.length > 0 && (
                    <>
                      <p className={styles["reference__subtier-label"]}>
                        {t("reference.noPreviewGroup")}
                      </p>
                      {withoutPreview.map((entry) =>
                        renderItem(entry, selectedName, onSelectEntry, t),
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      )}
      {hookEntries.length > 0 && (
        <div className={styles["reference__group"]}>
          <h2>{t("reference.hooks")}</h2>
          <nav aria-label={t("reference.hooks")}>
            {hookEntries.map((entry) => renderItem(entry, selectedName, onSelectEntry, t))}
          </nav>
        </div>
      )}
      {visibleEntries.length === 0 && (
        <p className={styles["reference__empty"]}>{t("reference.noUsage")}</p>
      )}
    </aside>
  );
}
