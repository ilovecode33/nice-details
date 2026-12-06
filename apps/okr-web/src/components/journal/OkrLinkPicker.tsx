import { useMemo, useState } from "react";
import { Badge, EmptyState, SearchBar, Sheet } from "@ilovecode33/ui";
import type { JournalLink, Objective } from "@ilovecode33/okr-shared";
import { Target } from "lucide-react";
import { useOkrI18n } from "../../i18n";
import styles from "./OkrLinkPicker.module.css";

export interface OkrLinkPickerProps {
  open: boolean;
  objectives: ReadonlyArray<Objective>;
  onSelect: (link: JournalLink, label: string) => void;
  onClose: () => void;
}

/** Sheet allowing the user to pick an Objective or Key Result to insert inline. */
export function OkrLinkPicker({ open, objectives, onSelect, onClose }: OkrLinkPickerProps) {
  const { t } = useOkrI18n();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return objectives;
    return objectives
      .map((objective) => {
        const objectiveMatches = objective.title.toLowerCase().includes(normalized);
        const matchingKrs = objective.keyResults.filter((kr) =>
          kr.title.toLowerCase().includes(normalized),
        );
        if (objectiveMatches) return objective;
        if (matchingKrs.length > 0) return { ...objective, keyResults: matchingKrs };
        return null;
      })
      .filter((item): item is Objective => item !== null);
  }, [objectives, query]);

  function handleSelect(link: JournalLink, label: string) {
    setQuery("");
    onSelect(link, label);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("journal.picker.title")}
      closeLabel={t("common.close")}
    >
      <div className={styles.body}>
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={t("journal.picker.searchPlaceholder")}
          label={t("journal.picker.searchLabel")}
          clearLabel={t("common.close")}
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Target />}
            title={
              objectives.length === 0 ? t("journal.picker.empty") : t("journal.picker.noMatches")
            }
            detail={t("journal.picker.emptyDetail")}
          />
        ) : (
          <div className={styles.groups} role="list">
            {filtered.map((objective) => (
              <div key={objective.id} className={styles.group} role="listitem">
                <button
                  type="button"
                  className={styles.item}
                  onClick={() =>
                    handleSelect(
                      { type: "objective", objectiveId: objective.id },
                      `O: ${objective.title}`,
                    )
                  }
                >
                  <Badge tone="accent">
                    <span aria-hidden="true">🎯</span> O
                  </Badge>
                  <span className={styles.itemTitle}>{objective.title}</span>
                </button>

                {objective.keyResults.length > 0 && (
                  <div className={styles.krs}>
                    {objective.keyResults.map((kr) => (
                      <button
                        key={kr.id}
                        type="button"
                        className={`${styles.item} ${styles.krItem}`}
                        onClick={() =>
                          handleSelect(
                            {
                              type: "keyResult",
                              objectiveId: objective.id,
                              keyResultId: kr.id,
                            },
                            `KR: ${kr.title}`,
                          )
                        }
                      >
                        <Badge tone="neutral">
                          <span aria-hidden="true">✨</span> KR
                        </Badge>
                        <span className={styles.itemTitle}>{kr.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
