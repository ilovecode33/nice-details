import { Badge, Button } from "@ilovecode33/ui";
import {
  isNewerJournalEntry,
  isoWeekLabel,
  type JournalEntry,
  type Objective,
} from "@ilovecode33/okr-shared";
import { Pencil, Trash2 } from "lucide-react";
import { useOkrI18n } from "../../i18n";
import { resolveJournalLink } from "./journalLinks";
import styles from "./JournalCard.module.css";

export interface JournalCardProps {
  entry: JournalEntry;
  objectives: ReadonlyArray<Objective>;
  onOpen: () => void;
  onDelete: () => void;
}

/** Compact list row displaying one journal entry summary, linked O / KR badges, and actions. */
export function JournalCard({ entry, objectives, onOpen, onDelete }: JournalCardProps) {
  const { t } = useOkrI18n();
  const newer = isNewerJournalEntry(entry);
  const resolvedLinks = entry.links.map((link) =>
    resolveJournalLink(link, objectives, t("journal.link.removed")),
  );
  const titleText = entry.title.trim() || t("journal.untitled");
  const preview = entry.body.trim();
  const weekLabel = isoWeekLabel(entry.date);

  return (
    <article className={styles.row}>
      <button type="button" className={styles.main} onClick={onOpen}>
        <div className={styles.topLine}>
          <h2 className={styles.title}>{titleText}</h2>
          {newer && <Badge tone="neutral">{t("journal.newerBadge")}</Badge>}
        </div>

        {preview && <p className={styles.preview}>{preview}</p>}

        <div className={styles.links} aria-label={t("journal.links.aria")}>
          <time className={styles.date} dateTime={entry.date}>
            {entry.date}
          </time>
          {weekLabel && <Badge tone="accent">{weekLabel}</Badge>}
          {resolvedLinks.map((item) => (
            <Badge
              key={item.key}
              tone={item.missing ? "neutral" : item.badgePrefix === "O" ? "accent" : "neutral"}
            >
              <span className={styles.linkIcon} aria-hidden="true">
                {item.badgePrefix === "O" ? "🎯" : "✨"}
              </span>
              {item.label}
            </Badge>
          ))}
        </div>
      </button>

      <div className={styles.actions}>
        <Button
          variant="plain"
          size="compact"
          icon={<Pencil size={15} />}
          aria-label={t("journal.card.editAria", { title: titleText })}
          onClick={onOpen}
        />
        <Button
          variant="plain"
          size="compact"
          icon={<Trash2 size={15} />}
          aria-label={t("journal.card.deleteAria", { title: titleText })}
          onClick={onDelete}
        />
      </div>
    </article>
  );
}
