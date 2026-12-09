import { useMemo, useState, type KeyboardEvent } from "react";
import { Badge, EmptyState, SearchBar, Sheet } from "@ilovecode33/ui";
import type { JournalEntry, Objective } from "@ilovecode33/okr-shared";
import { Search } from "lucide-react";
import { useOkrI18n } from "../i18n";
import styles from "./QuickSearchSheet.module.css";

type SearchHit =
  | { id: string; kind: "objective"; title: string; detail: string; objective: Objective }
  | { id: string; kind: "keyResult"; title: string; detail: string; objective: Objective }
  | { id: string; kind: "journal"; title: string; detail: string; entry: JournalEntry };

export interface QuickSearchSheetProps {
  open?: boolean;
  objectives: readonly Objective[];
  journals: readonly JournalEntry[];
  onSelectObjective: (objective: Objective) => void;
  onSelectJournal: (entry: JournalEntry) => void;
  onClose: () => void;
}

/** Cross-workspace quick search modal spanning objectives, key results, and journal entries. */
export function QuickSearchSheet({
  open = true,
  objectives,
  journals,
  onSelectObjective,
  onSelectJournal,
  onClose,
}: QuickSearchSheetProps) {
  const { t } = useOkrI18n();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchHit[] = [];

    for (const objective of objectives) {
      const objMatches =
        !q ||
        objective.title.toLowerCase().includes(q) ||
        objective.note.toLowerCase().includes(q) ||
        objective.period.toLowerCase().includes(q);
      if (objMatches) {
        list.push({
          id: `o:${objective.id}`,
          kind: "objective",
          title: objective.title,
          detail: objective.note
            ? `${objective.period} · ${objective.note}`
            : `${objective.period} · ${objective.startDate} – ${objective.endDate}`,
          objective,
        });
      }
      for (const kr of objective.keyResults) {
        const krMatches =
          q.length > 0 &&
          (kr.title.toLowerCase().includes(q) || (kr.description ?? "").toLowerCase().includes(q));
        if (krMatches) {
          list.push({
            id: `kr:${objective.id}:${kr.id}`,
            kind: "keyResult",
            title: kr.title,
            detail: `${objective.title} · ${kr.current} / ${kr.target}`,
            objective,
          });
        }
      }
    }

    for (const entry of journals) {
      const title = entry.title.trim() || t("journal.untitled");
      const matches =
        !q ||
        title.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q) ||
        entry.date.includes(q);
      if (matches) {
        const snippet = entry.body.replace(/\s+/g, " ").trim().slice(0, 90);
        list.push({
          id: `j:${entry.id}`,
          kind: "journal",
          title,
          detail: snippet ? `${entry.date} · ${snippet}` : entry.date,
          entry,
        });
      }
    }

    return list.slice(0, 20);
  }, [objectives, journals, query, t]);

  const safeIndex = hits.length === 0 ? 0 : Math.min(activeIndex, hits.length - 1);

  function activateHit(hit: SearchHit) {
    if (hit.kind === "journal") onSelectJournal(hit.entry);
    else onSelectObjective(hit.objective);
    onClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (hits.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((safeIndex + 1) % hits.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((safeIndex - 1 + hits.length) % hits.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = hits[safeIndex];
      if (target) activateHit(target);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t("search.title")} closeLabel={t("common.close")}>
      <div className={styles.body} onKeyDown={handleKeyDown}>
        <SearchBar
          value={query}
          onChange={(next) => {
            setQuery(next);
            setActiveIndex(0);
          }}
          placeholder={t("search.placeholder")}
          label={t("search.label")}
          clearLabel={t("common.close")}
        />

        {hits.length === 0 ? (
          <EmptyState icon={<Search />} title={t("search.empty")} />
        ) : (
          <ul className={styles.results} role="listbox" aria-label={t("search.title")}>
            {hits.map((hit, index) => (
              <li key={hit.id} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={index === safeIndex}
                  className={
                    index === safeIndex
                      ? `${styles.resultButton} ${styles.resultButtonActive}`
                      : styles.resultButton
                  }
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => activateHit(hit)}
                >
                  <span className={styles.resultHead}>
                    <Badge tone={hit.kind === "journal" ? "neutral" : "accent"}>
                      {t(`search.type.${hit.kind}`)}
                    </Badge>
                    <span className={styles.resultTitle}>{hit.title}</span>
                  </span>
                  <span className={styles.resultDetail}>{hit.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
}
