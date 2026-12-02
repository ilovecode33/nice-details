import type { RawPost } from "./types";

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n*/;

/** Splits optional leading YAML key-value frontmatter from a Markdown body. */
export function extractFrontmatter(source: string): {
  attributes: Record<string, string>;
  body: string;
} {
  const match = FRONTMATTER_PATTERN.exec(source);
  if (!match) {
    return { attributes: {}, body: source };
  }

  const attributes: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim();
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key) attributes[key] = value;
  }

  return {
    attributes,
    body: source.slice(match[0].length),
  };
}

/** Parses one Markdown source file into a `RawPost` record. */
export function parseRawPost(defaultSlug: string, source: string): RawPost {
  const { attributes, body } = extractFrontmatter(source);
  const slug = attributes.slug || defaultSlug;
  const date = attributes.date ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Post "${slug}" is missing a valid YYYY-MM-DD date in frontmatter`);
  }
  return { slug, date, markdown: body };
}

/** Returns raw posts ordered newest-first by ISO `date`. */
export function sortRawPosts(posts: readonly RawPost[]): RawPost[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/** Looks up a raw post by its route slug. */
export function findRawPostIn(
  posts: readonly RawPost[],
  slug: string | undefined,
): RawPost | undefined {
  if (!slug) return undefined;
  return posts.find((post) => post.slug === slug);
}
