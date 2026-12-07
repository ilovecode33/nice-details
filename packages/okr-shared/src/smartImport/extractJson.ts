/** Result of extracting a JSON value from pasted LLM text. */
export type ExtractJsonResult =
  | { ok: true; value: unknown }
  | { ok: false; code: "empty" | "invalidJson" };

function isPreferredPayload(value: unknown): boolean {
  if (Array.isArray(value)) return true;
  if (value && typeof value === "object" && "operations" in value) return true;
  return false;
}

function tryParse(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
}

function extractFencedCandidates(text: string): string[] {
  const jsonTagged: string[] = [];
  const untagged: string[] = [];
  const pattern = /```([a-zA-Z0-9_-]*)[ \t]*\r?\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null = pattern.exec(text);
  while (match !== null) {
    const lang = (match[1] ?? "").trim().toLowerCase();
    const body = (match[2] ?? "").trim();
    if (body) {
      if (lang === "json") jsonTagged.push(body);
      else untagged.push(body);
    }
    match = pattern.exec(text);
  }
  return [...jsonTagged, ...untagged];
}

function extractBalancedCandidate(
  text: string,
  openChar: "{" | "[",
  closeChar: "}" | "]",
): string[] {
  const results: string[] = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      if (depth > 0) inString = true;
      continue;
    }

    if (ch === openChar) {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === closeChar && depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        results.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return results;
}

function pickBestParsed(candidates: string[]): { ok: true; value: unknown } | null {
  let fallback: unknown;
  let hasFallback = false;

  for (const candidate of candidates) {
    const parsed = tryParse(candidate);
    if (!parsed.ok) continue;
    if (isPreferredPayload(parsed.value)) return parsed;
    if (!hasFallback) {
      fallback = parsed.value;
      hasFallback = true;
    }
  }
  return hasFallback ? { ok: true, value: fallback } : null;
}

/**
 * Extracts and parses a JSON payload from raw text, Markdown fenced code blocks,
 * or prose containing an embedded JSON object or array.
 */
export function extractJsonFromText(text: string): ExtractJsonResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, code: "empty" };

  const direct = tryParse(trimmed);
  if (direct.ok) return direct;

  const fromFences = pickBestParsed(extractFencedCandidates(trimmed));
  if (fromFences) return fromFences;

  const fromBalanced = pickBestParsed([
    ...extractBalancedCandidate(trimmed, "{", "}"),
    ...extractBalancedCandidate(trimmed, "[", "]"),
  ]);
  if (fromBalanced) return fromBalanced;

  return { ok: false, code: "invalidJson" };
}
