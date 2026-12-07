import { formatValue, keyResultProgress, objectiveProgress } from "../math";
import {
  formatQuarterSpan,
  objectiveQuarters,
  periodProgress,
  toDateOnly,
  type PeriodProgress,
} from "../period";
import type { KeyResult, Objective } from "../types";

/** Localized labels used when rendering active OKRs into an LLM review prompt. */
export interface ActiveOkrPromptLabels {
  heading?: string;
  asOf?: string;
  owner?: string;
  activeCount?: string;
  id?: string;
  period?: string;
  daysLeft?: string;
  timeElapsed?: string;
  progress?: string;
  note?: string;
  keyResults?: string;
  measurement?: string;
  start?: string;
  weight?: string;
  reviewIntro?: string;
  reviewPrompt1?: string;
  reviewPrompt2?: string;
  reviewPrompt3?: string;
  jsonIntro?: string;
  jsonRules?: string;
}

/** Options for formatting active OKRs into an AI-ready Markdown prompt. */
export interface FormatActiveOkrsOptions {
  now?: Date | string;
  ownerName?: string;
  locale?: string;
  labels?: ActiveOkrPromptLabels;
}

/** An active objective paired with its time-window countdown metadata. */
export interface ActiveObjectiveItem {
  objective: Objective;
  timing: PeriodProgress;
}

const DEFAULT_LABELS: Required<ActiveOkrPromptLabels> = {
  heading: "Active OKRs",
  asOf: "Date",
  owner: "Owner",
  activeCount: "Active objectives",
  id: "ID",
  period: "Period",
  daysLeft: "days left",
  timeElapsed: "time elapsed",
  progress: "Progress",
  note: "Note",
  keyResults: "Key results",
  measurement: "Measurement",
  start: "Start",
  weight: "Weight",
  reviewIntro: "Please review these active OKRs and suggest improvements:",
  reviewPrompt1: "Are the objectives clear, outcome-oriented, and aligned with their key results?",
  reviewPrompt2:
    "Are any key results missing measurable criteria, realistic targets, or leading indicators?",
  reviewPrompt3:
    "Given the current progress vs. elapsed time, which key results are at risk and what concrete adjustments do you recommend?",
  jsonIntro:
    "If you propose creating, updating, or deleting objectives or key results, include a ```json code block in the following format so it can be imported directly:",
  jsonRules:
    "Reuse the exact `id` shown above when updating or deleting an existing objective or key result, and omit unchanged fields.",
};

const SMART_IMPORT_JSON_TEMPLATE = [
  "```json",
  "{",
  '  "operations": [',
  "    {",
  '      "action": "create",',
  '      "title": "New objective title",',
  '      "note": "Optional context",',
  '      "startDate": "YYYY-MM-DD",',
  '      "endDate": "YYYY-MM-DD",',
  '      "keyResults": [',
  '        { "title": "Key result title", "description": "How it is measured", "start": 0, "target": 100, "current": 0, "weight": 5, "step": 5 }',
  "      ]",
  "    },",
  "    {",
  '      "action": "update",',
  '      "id": "<objective-id>",',
  '      "title": "Updated title",',
  '      "note": "Updated note",',
  '      "startDate": "YYYY-MM-DD",',
  '      "endDate": "YYYY-MM-DD",',
  '      "keyResults": [',
  '        { "action": "add", "title": "New KR", "description": "Optional", "start": 0, "target": 100, "current": 0, "weight": 5, "step": 5 },',
  '        { "action": "update", "id": "<kr-id>", "title": "Updated KR", "target": 100, "current": 50 },',
  '        { "action": "delete", "id": "<kr-id>" }',
  "      ]",
  "    },",
  "    {",
  '      "action": "delete",',
  '      "id": "<objective-id>"',
  "    }",
  "  ]",
  "}",
  "```",
].join("\n");

/** Selects objectives whose date window is active on `now`, sorted by fewest days left. */
export function selectActiveObjectives(
  objectives: readonly Objective[],
  now: Date | string = new Date(),
): ActiveObjectiveItem[] {
  return objectives
    .map((objective) => ({
      objective,
      timing: periodProgress(objective.startDate, objective.endDate, now),
    }))
    .filter((item) => item.timing.status === "active")
    .sort((a, b) => a.timing.daysLeft - b.timing.daysLeft);
}

function formatKeyResultLines(
  kr: KeyResult,
  index: number,
  locale: string,
  labels: Required<ActiveOkrPromptLabels>,
): string[] {
  const pct = Math.round(keyResultProgress(kr) * 100);
  const current = formatValue(kr.current, locale);
  const target = formatValue(kr.target, locale);
  const start = formatValue(kr.start, locale);
  const lines = [
    `  ${index + 1}. ${kr.title} [${labels.id}: \`${kr.id}\`] — ${current} / ${target} (${labels.start}: ${start}, ${labels.weight}: ${kr.weight}, ${labels.progress}: ${pct}%)`,
  ];
  const description = kr.description?.trim();
  if (description) lines.push(`     - ${labels.measurement}: ${description}`);
  return lines;
}

function formatObjectiveBlock(
  item: ActiveObjectiveItem,
  index: number,
  locale: string,
  labels: Required<ActiveOkrPromptLabels>,
): string {
  const { objective, timing } = item;
  const span = formatQuarterSpan(objectiveQuarters(objective));
  const periodLabel = `${span} (${objective.startDate} – ${objective.endDate})`;
  const pct = Math.round(objectiveProgress(objective) * 100);

  const lines = [
    `## ${index + 1}. ${objective.title}`,
    `- ${labels.id}: \`${objective.id}\``,
    `- ${labels.period}: ${periodLabel} · ${timing.daysLeft} ${labels.daysLeft} · ${timing.percent}% ${labels.timeElapsed}`,
    `- ${labels.progress}: ${pct}%`,
  ];

  const note = objective.note.trim();
  if (note) lines.push(`- ${labels.note}: ${note}`);

  if (objective.keyResults.length > 0) {
    lines.push(`- ${labels.keyResults}:`);
    objective.keyResults.forEach((kr, krIndex) => {
      lines.push(...formatKeyResultLines(kr, krIndex, locale, labels));
    });
  }

  return lines.join("\n");
}

/**
 * Formats currently active objectives and their key results into a structured
 * Markdown prompt ready to paste into an LLM for review and optimization advice.
 * Returns an empty string when no objective is active on `now`.
 */
export function formatActiveOkrsPrompt(
  objectives: readonly Objective[],
  options: FormatActiveOkrsOptions = {},
): string {
  const now = options.now ?? new Date();
  const active = selectActiveObjectives(objectives, now);
  if (active.length === 0) return "";

  const locale = options.locale ?? "en-US";
  const labels = { ...DEFAULT_LABELS, ...options.labels };
  const owner = options.ownerName?.trim();
  const asOfDate = toDateOnly(now);

  const header = [`# ${labels.heading}`, `- ${labels.asOf}: ${asOfDate}`];
  if (owner) header.push(`- ${labels.owner}: ${owner}`);
  header.push(`- ${labels.activeCount}: ${active.length}`);

  const blocks = active.map((item, index) => formatObjectiveBlock(item, index, locale, labels));
  const reviewSection = [
    "---",
    labels.reviewIntro,
    `1. ${labels.reviewPrompt1}`,
    `2. ${labels.reviewPrompt2}`,
    `3. ${labels.reviewPrompt3}`,
    "",
    labels.jsonIntro,
    `- ${labels.jsonRules}`,
    "",
    SMART_IMPORT_JSON_TEMPLATE,
  ].join("\n");

  return [header.join("\n"), ...blocks, reviewSection].join("\n\n");
}
