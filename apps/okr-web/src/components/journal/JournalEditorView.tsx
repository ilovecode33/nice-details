import { useCallback, useId, useState } from "react";
import { Badge, Banner, Button, Card, DatePicker, TextInput } from "@ilovecode33/ui";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  isNewerJournalEntry,
  isoWeekLabel,
  newId,
  todayIso,
  type JournalEntry,
  type JournalLink,
  type Objective,
} from "@ilovecode33/okr-shared";
import { Check, Trash2 } from "lucide-react";
import { useOkrI18n } from "../../i18n";
import { resolveJournalLink } from "./journalLinks";
import { JournalTextEditor, type JournalEditorChange } from "./JournalTextEditor";
import type { JournalEditorFeatures } from "./plugins/types";
import styles from "./JournalEditorView.module.css";

export interface JournalEditorViewProps {
  /** Existing entry to edit, or `null` when creating a new entry. */
  entry: JournalEntry | null;
  objectives: ReadonlyArray<Objective>;
  /** Feature switches controlling which editor plugins/controls are enabled. */
  features?: Partial<JournalEditorFeatures>;
  onSave: (entry: JournalEntry) => void;
  onDelete?: (entry: JournalEntry) => void;
}

/** Full-page journal editor subview with date, title, plugin-powered body, and OKR links. */
export function JournalEditorView({
  entry,
  objectives,
  features,
  onSave,
  onDelete,
}: JournalEditorViewProps) {
  const { t, intlLocale } = useOkrI18n();
  const dateFieldId = useId();
  const isNewer = entry ? isNewerJournalEntry(entry) : false;

  const [date, setDate] = useState(() => entry?.date ?? todayIso());
  const [title, setTitle] = useState(() => entry?.title ?? "");
  const [body, setBody] = useState(() => entry?.body ?? "");
  const [content, setContent] = useState(() => entry?.content ?? "");
  const [links, setLinks] = useState<JournalLink[]>(() => entry?.links ?? []);
  const [error, setError] = useState("");

  const handleEditorChange = useCallback((snapshot: JournalEditorChange) => {
    setBody(snapshot.text);
    setContent(snapshot.html);
    setLinks(snapshot.links);
    setError("");
  }, []);

  function handleSave() {
    if (isNewer) return;
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle && !trimmedBody && links.length === 0) {
      setError(t("journal.editor.emptyError"));
      return;
    }

    const now = new Date().toISOString();
    const next: JournalEntry = {
      schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
      id: entry?.id ?? newId(),
      date: date || todayIso(),
      title: trimmedTitle,
      body: trimmedBody,
      content,
      links,
      createdAt: entry?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(next);
  }

  const resolvedLinks = links.map((link) =>
    resolveJournalLink(link, objectives, t("journal.link.removed")),
  );
  const weekLabel = isoWeekLabel(date);

  return (
    <Card>
      <div className={styles.editor}>
        {isNewer && entry && (
          <Banner
            tone="info"
            message={t("journal.editor.newerNotice", { version: entry.schemaVersion })}
          />
        )}

        <div className={styles.metaRow}>
          <div className={styles.field}>
            <span className={styles.dateLabelRow}>
              <label className={styles.fieldLabel} htmlFor={dateFieldId}>
                {t("journal.editor.date")}
              </label>
              {weekLabel && <Badge tone="accent">{weekLabel}</Badge>}
            </span>
            <DatePicker
              id={dateFieldId}
              className={styles.dateInput}
              value={date}
              disabled={isNewer}
              clearable={false}
              locale={intlLocale}
              placeholder={t("calendar.selectDate")}
              dialogLabel={t("journal.editor.date")}
              closeLabel={t("common.close")}
              labels={{
                previousMonth: t("calendar.previousMonth"),
                nextMonth: t("calendar.nextMonth"),
                today: t("calendar.today"),
                clear: t("calendar.clear"),
              }}
              onChange={setDate}
            />
          </div>

          <label className={`${styles.field} ${styles.titleField}`}>
            <span className={styles.fieldLabel}>{t("journal.editor.titleLabel")}</span>
            <TextInput
              value={title}
              disabled={isNewer}
              placeholder={t("journal.editor.titlePlaceholder")}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError("");
              }}
            />
          </label>
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t("journal.editor.bodyLabel")}</span>
          <JournalTextEditor
            initialHTML={entry?.content}
            initialText={entry?.body}
            objectives={objectives}
            label={t("journal.editor.bodyLabel")}
            placeholder={t("journal.editor.bodyPlaceholder")}
            readonly={isNewer}
            features={features}
            onChange={handleEditorChange}
          />
        </div>

        {resolvedLinks.length > 0 && (
          <div className={styles.linkedSummary} aria-label={t("journal.links.aria")}>
            <span className={styles.fieldLabel}>{t("journal.editor.linkedHeading")}</span>
            <div className={styles.chips}>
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
          </div>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.footer}>
          {entry && onDelete && (
            <Button variant="plain" icon={<Trash2 size={16} />} onClick={() => onDelete(entry)}>
              {t("common.delete")}
            </Button>
          )}
          {!isNewer && (
            <Button variant="primary" icon={<Check size={16} />} onClick={handleSave}>
              {t("journal.editor.save")}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
