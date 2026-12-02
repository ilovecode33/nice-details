import { TextInput } from "@ilovecode33/ui";
import type { LibraryReferenceEntry } from "../generated-library-reference";
import type { TranslationKey } from "../i18n";
import styles from "../ComponentReference.module.css";

type Translate = (key: TranslationKey) => string;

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
  return (
    <aside className={styles["reference__browser"]} aria-label={t("reference.search")}>
      <TextInput
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={t("reference.search")}
        aria-label={t("reference.search")}
      />
      {(["component", "hook"] as const).map((kind) => {
        const entries = visibleEntries.filter((entry) => entry.kind === kind);
        if (!entries.length) return null;
        return (
          <div className={styles["reference__group"]} key={kind}>
            <h2>{t(kind === "component" ? "reference.components" : "reference.hooks")}</h2>
            <nav aria-label={t(kind === "component" ? "reference.components" : "reference.hooks")}>
              {entries.map((entry) => (
                <button
                  className={styles["reference__item"]}
                  type="button"
                  key={entry.name}
                  aria-current={entry.name === selectedName ? "page" : undefined}
                  onClick={() => onSelectEntry(entry.name)}
                >
                  <span>{entry.name}</span>
                  <span aria-hidden="true">{entry.kind === "component" ? "UI" : "ƒ"}</span>
                </button>
              ))}
            </nav>
          </div>
        );
      })}
      {visibleEntries.length === 0 && (
        <p className={styles["reference__empty"]}>{t("reference.noUsage")}</p>
      )}
    </aside>
  );
}
