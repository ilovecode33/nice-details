/** Schemes a link or image may use; anything else becomes `#`. */
const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i;
const SAFE_RELATIVE = /^(\/|\.{1,2}\/|#|\?)/;

/** Replaces unsafe link/image schemes with `#` while allowing relative and safe protocols. */
export function safeUrl(url: string | null | undefined): string {
  const value = (url ?? "").trim();
  if (!value) return "#";
  if (SAFE_RELATIVE.test(value)) return value;
  return SAFE_SCHEME.test(value) ? value : "#";
}

/** Escapes HTML special characters for safe interpolation inside attributes or fallback HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Lowercase, hyphenated, ASCII-only slug used for heading anchors. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
