/** Raw Markdown blog post with frontmatter metadata stripped. */
export interface RawPost {
  slug: string;
  /** ISO date (`YYYY-MM-DD`) declared in YAML frontmatter. */
  date: string;
  /** Markdown document body without the frontmatter block. */
  markdown: string;
}
