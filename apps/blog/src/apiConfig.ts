/**
 * Blog content API Worker URL. Override with `PUBLIC_BLOG_API_URL` for custom
 * domains, preview environments, or alternative local Worker ports.
 */
export const BLOG_API_URL =
  import.meta.env.PUBLIC_BLOG_API_URL ??
  (import.meta.env.DEV
    ? "http://127.0.0.1:8787"
    : "https://ilovecode33-blog-api.2y6ddt55g7.workers.dev");
