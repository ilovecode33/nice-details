import { useMemo, useState } from "react";
import { Button, Card, EmptyState, Select } from "@ilovecode33/ui";
import {
  quarterLabel,
  quarterOrder,
  type JournalEntry,
  type Objective,
} from "@ilovecode33/okr-shared";
import { NotebookPen, Plus } from "lucide-react";
import { useOkrI18n } from "../../i18n";
import { JournalCard } from "./JournalCard";
import styles from "./JournalView.module.css";

export interface JournalViewProps {
  entries: ReadonlyArray<JournalEntry>;
  objectives: ReadonlyArray<Objective>;
  onNewEntry: () => void;
  onOpenEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entry: JournalEntry) => void;
}

/** Displays the period-filterable list of journal entries and primary creation action. */
export function JournalView({
  entries,
  objectives,
  onNewEntry,
  onOpenEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const { t } = useOkrI18n();
  const [period, setPeriod] = useState("all");

  const periods = useMemo(() => {
    const unique = new Set<string>();
    for (const entry of entries) {
      const label = quarterLabel(entry.date);
      if (label) unique.add(label);
    }
    return Array.from(unique).sort((a, b) => {
      const ao = quarterOrder(a);
      const bo = quarterOrder(b);
      if (ao !== null && bo !== null) return bo - ao;
      return b.localeCompare(a);
    });
  }, [entries]);

  const periodOptions = useMemo(
    () => [
      { value: "all", label: t("toolbar.allPeriods") },
      ...periods.map((value) => ({ value, label: value })),
    ],
    [periods, t],
  );

  const effectivePeriod = period === "all" || periods.includes(period) ? period : "all";

  const visible = useMemo(() => {
    if (effectivePeriod === "all") return entries;
    return entries.filter((entry) => quarterLabel(entry.date) === effectivePeriod);
  }, [entries, effectivePeriod]);

  return (
    <>
      <section className={styles.toolbar} aria-label={t("journal.toolbar.aria")}>
        <div className={styles.filter}>
          <Select
            aria-label={t("journal.filter.aria")}
            value={effectivePeriod}
            options={periodOptions}
            onChange={(event) => setPeriod(event.target.value)}
          />
        </div>
        <Button className={styles.newButton} variant="primary" icon={<Plus />} onClick={onNewEntry}>
          {t("journal.newEntry")}
        </Button>
      </section>

      {visible.length === 0 ? (
        <Card>
          <div className={styles.empty}>
            <EmptyState
              icon={<NotebookPen />}
              title={
                entries.length > 0 ? t("journal.empty.noFilterMatches") : t("journal.empty.title")
              }
              detail={t("journal.empty.detail")}
            />
            <Button variant="primary" icon={<Plus />} onClick={onNewEntry}>
              {t("journal.newEntry")}
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <section className={styles.list} aria-label={t("journal.list.aria")}>
            {visible.map((entry) => (
              <JournalCard
                key={entry.id}
                entry={entry}
                objectives={objectives}
                onOpen={() => onOpenEntry(entry)}
                onDelete={() => onDeleteEntry(entry)}
              />
            ))}
          </section>
        </Card>
      )}
    </>
  );
}
