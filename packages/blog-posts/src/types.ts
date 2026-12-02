/** Rendered blog post ready for list and article views. */
export interface Post {
  slug: string;
  /** ISO date (`YYYY-MM-DD`) displayed above the article. */
  date: string;
  /** Title parsed from the document's first `# ` heading, or `slug` as fallback. */
  title: string;
  html: string;
  excerpt: string;
  readingMinutes: number;
}

/** Raw article input used to build the post catalog. */
export interface PostEntry {
  slug: string;
  date: string;
  markdown: string;
}
