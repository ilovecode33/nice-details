export interface MarkdownHeading {
  /** Heading level, 2–6 (the document title is level 1). */
  level: number;
  text: string;
  /** Fragment id shared with the rendered heading. */
  id: string;
}

export interface MarkdownSummary {
  title: string;
  /** Estimated reading time in whole minutes, at 200 words per minute. */
  readingMinutes: number;
  /** First non-heading paragraph trimmed at a word boundary. */
  excerpt: string;
}

export interface MarkdownDocument {
  html: string;
  headings: MarkdownHeading[];
  /** Estimated reading time in whole minutes, at 200 words per minute. */
  readingMinutes: number;
  /** First paragraph as plain text, for lists and previews. */
  excerpt: string;
}

export interface MarkdownOptions {
  /**
   * Escape raw HTML instead of passing it through. Default true: article
   * sources are trusted, but escaping keeps the renderer safe when the source
   * comes from elsewhere.
   */
  escapeHtml?: boolean;
}
