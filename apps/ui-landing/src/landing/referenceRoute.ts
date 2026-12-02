export const DEFAULT_REFERENCE_NAME = "TextInput";

export function referencePath(name: string): string {
  return `/reference/${encodeURIComponent(name)}`;
}

export function readReferenceFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const match = window.location.pathname.match(/^\/reference(?:\/([^/]+))?\/?$/);
  if (match) {
    return match[1] ? decodeURIComponent(match[1]) : DEFAULT_REFERENCE_NAME;
  }
  return new URLSearchParams(window.location.search).get("reference");
}
