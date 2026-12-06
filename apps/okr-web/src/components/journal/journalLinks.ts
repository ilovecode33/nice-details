import type { EditorReference } from "@ilovecode33/editor-core";
import {
  dedupeJournalLinks,
  journalLinkKey,
  type JournalLink,
  type Objective,
} from "@ilovecode33/okr-shared";

export const OBJECTIVE_REF_KIND = "objective";
export const KEY_RESULT_REF_KIND = "keyResult";

export interface ResolvedJournalLink {
  key: string;
  link: JournalLink;
  badgePrefix: "O" | "KR";
  label: string;
  parentTitle?: string;
  missing: boolean;
}

/** Converts an Objective or KeyResult `JournalLink` into an `editor-core` reference. */
export function toEditorReference(link: JournalLink, label: string): EditorReference {
  if (link.type === "objective") {
    return { kind: OBJECTIVE_REF_KIND, id: link.objectiveId, label };
  }
  return {
    kind: KEY_RESULT_REF_KIND,
    id: `${link.objectiveId}/${link.keyResultId}`,
    label,
  };
}

/** Converts an `editor-core` inline reference back into a typed `JournalLink`. */
export function fromEditorReference(ref: EditorReference): JournalLink | null {
  if (ref.kind === OBJECTIVE_REF_KIND && ref.id) {
    return { type: "objective", objectiveId: ref.id };
  }
  if (ref.kind === KEY_RESULT_REF_KIND) {
    const slash = ref.id.indexOf("/");
    if (slash <= 0 || slash === ref.id.length - 1) return null;
    return {
      type: "keyResult",
      objectiveId: ref.id.slice(0, slash),
      keyResultId: ref.id.slice(slash + 1),
    };
  }
  return null;
}

/** Extracts deduplicated `JournalLink[]` from inline editor references. */
export function linksFromEditorReferences(
  references: ReadonlyArray<EditorReference>,
): JournalLink[] {
  const links: JournalLink[] = [];
  for (const ref of references) {
    const link = fromEditorReference(ref);
    if (link) links.push(link);
  }
  return dedupeJournalLinks(links);
}

/** Resolves a `JournalLink` against current objectives for display or chip relabeling. */
export function resolveJournalLink(
  link: JournalLink,
  objectives: ReadonlyArray<Objective>,
  fallbackLabel: string,
): ResolvedJournalLink {
  const key = journalLinkKey(link);
  const objective = objectives.find((item) => item.id === link.objectiveId);
  if (link.type === "objective") {
    return {
      key,
      link,
      badgePrefix: "O",
      label: objective ? `O: ${objective.title}` : fallbackLabel,
      missing: !objective,
    };
  }
  const kr = objective?.keyResults.find((item) => item.id === link.keyResultId);
  return {
    key,
    link,
    badgePrefix: "KR",
    label: kr ? `KR: ${kr.title}` : fallbackLabel,
    parentTitle: objective?.title,
    missing: !kr,
  };
}

/** Resolves the latest chip label for an inline `EditorReference`, or null if missing. */
export function resolveReferenceLabel(
  ref: EditorReference,
  objectives: ReadonlyArray<Objective>,
): string | null {
  const link = fromEditorReference(ref);
  if (!link) return null;
  const resolved = resolveJournalLink(link, objectives, ref.label);
  return resolved.missing ? null : resolved.label;
}
