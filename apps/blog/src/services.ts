export interface ServiceItem {
  id: "blog" | "ui-landing" | "editor" | "okr-web";
  titleKey: string;
  summaryKey: string;
  url: string;
}

const SERVICE_META: Array<Omit<ServiceItem, "url">> = [
  { id: "blog", titleKey: "blog.title", summaryKey: "blog.summary" },
  {
    id: "ui-landing",
    titleKey: "ui-landing.title",
    summaryKey: "ui-landing.summary",
  },
  { id: "editor", titleKey: "editor.title", summaryKey: "editor.summary" },
  { id: "okr-web", titleKey: "okr-web.title", summaryKey: "okr-web.summary" },
];

const LOCAL_URLS: Record<ServiceItem["id"], string> = {
  blog: "/",
  "ui-landing": "http://localhost:3200",
  editor: "http://localhost:3000",
  "okr-web": "http://localhost:3201",
};

const PROD_URLS: Partial<Record<ServiceItem["id"], string>> = {
  blog: "/",
  "ui-landing": "https://ui-landing.ilovecode33.fyi",
  "okr-web": "https://okr.ilovecode33.fyi",
};

function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function previewNumberFromHost(hostname: string): string | null {
  const match = hostname.match(/^pr-(\d+)\.ilovecode33-blog\.pages\.dev$/);
  return match ? match[1] : null;
}

function previewUrls(prNumber: string): Partial<Record<ServiceItem["id"], string>> {
  return {
    blog: "/",
    "ui-landing": `https://pr-${prNumber}.ilovecode33-ui.pages.dev`,
    "okr-web": `https://pr-${prNumber}.ilovecode33-okr-web.pages.dev`,
  };
}

/**
 * Resolves the Services directory links for the active environment:
 * - `blog` always points to itself (`/`)
 * - PR preview (`pr-<N>.ilovecode33-blog.pages.dev` or `PUBLIC_PR_NUMBER`): shows deployed preview apps
 * - local dev (`localhost` / `127.0.0.1`): shows all four local dev apps
 * - production: omits apps without a production deployment
 */
export function resolveServices({
  hostname = typeof window !== "undefined" ? window.location.hostname : "localhost",
  prNumber = import.meta.env.PUBLIC_PR_NUMBER ?? "",
}: {
  hostname?: string;
  prNumber?: string;
} = {}): ServiceItem[] {
  const pr = previewNumberFromHost(hostname) ?? (prNumber.trim() || null);

  let urls: Partial<Record<ServiceItem["id"], string>>;
  if (pr) {
    urls = previewUrls(pr);
  } else if (isLocalHost(hostname)) {
    urls = LOCAL_URLS;
  } else {
    urls = PROD_URLS;
  }

  return SERVICE_META.flatMap((meta) => {
    const url = urls[meta.id];
    return url ? [{ ...meta, url }] : [];
  });
}
