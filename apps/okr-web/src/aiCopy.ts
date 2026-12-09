import {
  formatActiveOkrsPrompt,
  type ActiveOkrPromptLabels,
  type AiPromptMode,
  type JournalEntry,
  type Objective,
} from "@ilovecode33/okr-shared";

export type CopyActiveOkrsResult = "copied" | "empty" | "failed";

type Translate = (key: string) => string;

/** Builds localized prompt section labels from the app's translation dictionary. */
export function buildAiPromptLabels(
  t: Translate,
  mode: AiPromptMode = "weekly_review",
): ActiveOkrPromptLabels {
  return {
    heading: t("aiPrompt.heading"),
    asOf: t("aiPrompt.asOf"),
    owner: t("aiPrompt.owner"),
    activeCount: t("aiPrompt.activeCount"),
    id: t("aiPrompt.id"),
    period: t("aiPrompt.period"),
    daysLeft: t("aiPrompt.daysLeft"),
    timeElapsed: t("aiPrompt.timeElapsed"),
    progress: t("aiPrompt.progress"),
    note: t("aiPrompt.note"),
    keyResults: t("aiPrompt.keyResults"),
    measurement: t("aiPrompt.measurement"),
    start: t("aiPrompt.start"),
    weight: t("aiPrompt.weight"),
    pace: t("aiPrompt.pace"),
    linkedJournals: t("aiPrompt.linkedJournals"),
    reviewIntro: t(`aiPrompt.mode.${mode}.intro`),
    reviewPrompt1: t(`aiPrompt.mode.${mode}.p1`),
    reviewPrompt2: t(`aiPrompt.mode.${mode}.p2`),
    reviewPrompt3: t(`aiPrompt.mode.${mode}.p3`),
    jsonIntro: t("aiPrompt.jsonIntro"),
    jsonRules: t("aiPrompt.jsonRules"),
  };
}

/** Formats active-period OKRs into an AI review prompt and writes it to the clipboard. */
export async function copyActiveOkrsForAi(
  objectives: readonly Objective[],
  {
    now,
    ownerName,
    locale,
    mode = "weekly_review",
    journals,
    journalDays,
    t,
  }: {
    now?: Date | string;
    ownerName?: string;
    locale: string;
    mode?: AiPromptMode;
    journals?: readonly JournalEntry[];
    journalDays?: number | "all";
    t: Translate;
  },
): Promise<CopyActiveOkrsResult> {
  const prompt = formatActiveOkrsPrompt(objectives, {
    now,
    ownerName,
    locale,
    mode,
    journals,
    journalDays,
    labels: buildAiPromptLabels(t, mode),
  });
  if (!prompt) return "empty";

  const writeText = typeof navigator !== "undefined" ? navigator.clipboard?.writeText : undefined;
  if (typeof writeText !== "function") return "failed";

  try {
    await writeText.call(navigator.clipboard, prompt);
    return "copied";
  } catch {
    return "failed";
  }
}
