export const ROUTES = {
  posts: "/",
  services: "/services",
  about: "/about",
} as const;

export const postPath = (slug: string) => `/posts/${slug}`;

export type RouteId = keyof typeof ROUTES;
const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];

export const LINKS: Array<{ id: RouteId; labelKey: string }> = [
  { id: "posts", labelKey: "nav.posts" },
  { id: "services", labelKey: "nav.services" },
  { id: "about", labelKey: "nav.about" },
];

export function routeIdFromPath(path: string): RouteId {
  if (path.startsWith("/posts/")) return "posts";
  return ROUTE_IDS.find((id) => ROUTES[id] === path) ?? "posts";
}
