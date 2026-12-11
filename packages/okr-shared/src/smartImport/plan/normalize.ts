export function normalizeObjectiveAction(raw: unknown): "create" | "update" | "delete" | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "create" || lower === "add") return "create";
  if (lower === "update" || lower === "edit" || lower === "modify") return "update";
  if (lower === "delete" || lower === "remove") return "delete";
  return null;
}

export function normalizeKrAction(
  raw: unknown,
  hasId: boolean,
): "add" | "update" | "delete" | null {
  if (raw === undefined || raw === null || raw === "") {
    return hasId ? "update" : "add";
  }
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "add" || lower === "create") return "add";
  if (lower === "update" || lower === "edit" || lower === "modify") return "update";
  if (lower === "delete" || lower === "remove") return "delete";
  return null;
}
