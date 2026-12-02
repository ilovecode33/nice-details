# Formatting and Markdown documentation

Scope: every source file tracked in this repository, and every Markdown document.

- Keep project documentation in English, as required by [`AGENTS.md`](../../../AGENTS.md).
- Oxfmt (`oxfmt`) is the formatter for TypeScript, TSX, CSS, HTML, JSON, YAML, and Markdown.
  Settings live in [`.oxfmtrc.json`](../../../.oxfmtrc.json), and ignored paths live in
  [`.prettierignore`](../../../.prettierignore) and `.oxfmtrc.json`.
- Format everything with `bun run format`; check everything with `bun run check:format`
  (`oxfmt --check`).
- Code lint runs with `bun run lint:code` (`oxlint --deny-warnings .`, configured in
  `.oxlintrc.json`).
- `bun run check:md` runs `bun run check:format` and then `markdownlint-cli2`, so a single command
  covers formatting and Markdown rules. The CI verify job runs `check:md` and `lint:code`.
- Run `bun run check:md` and `bun run lint:code` before opening or updating a pull request.
- Generated files keep their generator's exact output and are ignored
  (`apps/ui-landing/src/generated-library-reference.ts`,
  `packages/ui-tokens/generated/tokens.json`); never format them by hand.
