export const DEFAULT_REFERENCE_NAME = "TextInput";
export const ROADMAP_PATH = "/roadmap";
export const T0_SHOWCASE_PATH = "/roadmap/t0";

export type LandingRoute =
  | { kind: "gallery" }
  | { kind: "roadmap" }
  | { kind: "t0-showcase" }
  | { kind: "reference"; name: string };

export type LandingBackOrigin = { kind: "gallery" } | { kind: "roadmap" } | { kind: "t0-showcase" };

export interface LandingHistoryState {
  from?: LandingBackOrigin;
}

export function referencePath(name: string): string {
  return `/reference/${encodeURIComponent(name)}`;
}

export function routePath(route: LandingRoute): string {
  if (route.kind === "roadmap") return ROADMAP_PATH;
  if (route.kind === "t0-showcase") return T0_SHOWCASE_PATH;
  if (route.kind === "reference") return referencePath(route.name);
  return "/";
}

export function readRouteFromLocation(
  location: Pick<Location, "pathname" | "search">,
): LandingRoute {
  if (/^\/roadmap\/t0\/?$/.test(location.pathname)) {
    return { kind: "t0-showcase" };
  }
  if (/^\/roadmap\/?$/.test(location.pathname)) {
    return { kind: "roadmap" };
  }
  const refMatch = location.pathname.match(/^\/reference(?:\/([^/]+))?\/?$/);
  if (refMatch) {
    return {
      kind: "reference",
      name: refMatch[1] ? decodeURIComponent(refMatch[1]) : DEFAULT_REFERENCE_NAME,
    };
  }
  const legacyRef = new URLSearchParams(location.search).get("reference");
  if (legacyRef) {
    return { kind: "reference", name: legacyRef };
  }
  return { kind: "gallery" };
}

export function readRouteFromWindow(): LandingRoute {
  if (typeof window === "undefined") return { kind: "gallery" };
  return readRouteFromLocation(window.location);
}

export function readBackOriginFromState(state: unknown): LandingBackOrigin | null {
  if (!state || typeof state !== "object") return null;
  const from = (state as LandingHistoryState).from;
  if (!from || typeof from !== "object") return null;
  if (from.kind === "gallery" || from.kind === "roadmap" || from.kind === "t0-showcase") {
    return from;
  }
  return null;
}

export function readBackOriginFromWindow(): LandingBackOrigin | null {
  if (typeof window === "undefined") return null;
  return readBackOriginFromState(window.history.state);
}

/** Resolves the effective back destination: contextual origin first, canonical parent fallback otherwise. */
export function resolveBackTarget(
  route: LandingRoute,
  origin: LandingBackOrigin | null,
): LandingBackOrigin | null {
  if (route.kind === "gallery") return null;
  if (route.kind === "roadmap") return { kind: "gallery" };
  if (route.kind === "t0-showcase") return { kind: "roadmap" };
  return origin ?? { kind: "gallery" };
}
