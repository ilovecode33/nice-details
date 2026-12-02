import type { MarkedExtension, Token, Tokens } from "marked";
import { escapeHtml } from "./sanitize";

const HIGHLIGHT_THEME_TOKENS: Record<string, string> = {
  accent: "var(--accent)",
  "accent-soft": "var(--accent-soft)",
  "accent-tint": "var(--accent-tint)",
  "accent-glow": "var(--accent-glow)",
  success: "var(--success)",
  "success-soft": "var(--success-soft)",
  danger: "var(--danger)",
  "danger-soft": "var(--danger-soft)",
  primary: "var(--accent)",
};

const HIGHLIGHT_START = /(?:^|[^\\=])==(?![\s=.,;:!?)\]}])/;
const HIGHLIGHT_RULE = /^==((?:[^=\n]|=(?!=)|\n(?![ \t]*\n))+?)==(?:\{([^}\n]+)\})?(?!=)/;

interface HighlightToken extends Tokens.Generic {
  type: "highlight";
  raw: string;
  text: string;
  color?: string;
  tokens: Token[];
}

function hasBalancedParens(value: string): boolean {
  let depth = 0;
  for (const ch of value) {
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * Resolves a Markdown highlight color specifier to a safe CSS color or theme
 * token (`accent`, `success`, `danger`, `--token`, `var(--token)`, hex, named
 * color, or CSS color function). Unsafe values are dropped.
 */
export function resolveHighlightColor(rawColor: string | undefined): string | undefined {
  const value = (rawColor ?? "").trim();
  if (!value) return undefined;

  const themed = HIGHLIGHT_THEME_TOKENS[value.toLowerCase()];
  if (themed) return themed;

  if (/^--[a-zA-Z0-9_-]+$/.test(value)) return `var(${value})`;

  const cssVarMatch = /^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/.exec(value);
  if (cssVarMatch) return `var(${cssVarMatch[1]})`;

  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return value;
  if (/^[a-zA-Z]{3,32}$/.test(value)) return value;

  if (
    /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color-mix)\([^;{}<>'"\\]+\)$/i.test(value) &&
    !/(?:url|expression)\s*\(/i.test(value) &&
    hasBalancedParens(value)
  ) {
    return value;
  }

  return undefined;
}

function isTranslucentHighlight(color: string): boolean {
  const lower = color.toLowerCase();
  if (/^(?:rgba|hsla|color-mix)\(/.test(lower)) return true;
  if (/^var\(--[a-zA-Z0-9_-]+-(?:soft|tint)\)$/.test(color)) return true;
  if (/^#[0-9a-f]{4}$/.test(lower) && !lower.endsWith("f")) return true;
  if (/^#[0-9a-f]{8}$/.test(lower) && !lower.endsWith("ff")) return true;
  return /\//.test(color);
}

function hasBalancedBackticks(value: string): boolean {
  const ticks = value.match(/`+/g);
  if (!ticks) return true;
  let open: string | null = null;
  for (const run of ticks) {
    if (open === null) open = run;
    else if (open === run) open = null;
  }
  return open === null;
}

function isValidHighlightBody(content: string): boolean {
  return (
    !/^\s|\s$/.test(content) &&
    !/^[.,;:!?)\]}]/.test(content) &&
    !content.endsWith("\\") &&
    hasBalancedBackticks(content)
  );
}

/** Removes `==...=={color}` highlight syntax while keeping plain inner text for counting/summaries. */
export function stripHighlightSyntax(source: string): string {
  return source.replace(
    /(^|[^\\=])==((?:[^=\n]|=(?!=)|\n(?![ \t]*\n))+?)==(?:\{[^}\n]+\})?(?!=)/g,
    (full, prefix: string, content: string) =>
      isValidHighlightBody(content) ? `${prefix}${content}` : full,
  );
}

/** Marked extension supporting `==text==` and `==text=={color}` inline highlights. */
export const highlightExtension: MarkedExtension = {
  extensions: [
    {
      name: "highlight",
      level: "inline",
      start(src: string) {
        const match = HIGHLIGHT_START.exec(src);
        if (!match) return undefined;
        return match[0].startsWith("==") ? match.index : match.index + 1;
      },
      tokenizer(src: string) {
        const match = HIGHLIGHT_RULE.exec(src);
        if (!match) return undefined;
        const content = match[1];
        if (!isValidHighlightBody(content)) return undefined;
        const color = resolveHighlightColor(match[2]);
        const token: HighlightToken = {
          type: "highlight",
          raw: match[0],
          text: content,
          color,
          tokens: this.lexer.inlineTokens(content),
        };
        return token;
      },
      renderer(token) {
        const highlightToken = token as HighlightToken;
        const body = this.parser.parseInline(highlightToken.tokens);
        if (!highlightToken.color) {
          return `<mark>${body}</mark>`;
        }
        const safeColor = escapeHtml(highlightToken.color);
        const background = isTranslucentHighlight(highlightToken.color)
          ? "var(--md-highlight)"
          : "color-mix(in srgb, var(--md-highlight) 22%, transparent)";
        return `<mark data-highlight-color="${safeColor}" style="--md-highlight:${safeColor};background-color:${background}">${body}</mark>`;
      },
    },
  ],
};
