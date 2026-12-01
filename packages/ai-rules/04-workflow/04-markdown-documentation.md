# Formatting and Markdown documentation

Scope: every source file tracked in this repository, and every Markdown document.

- Keep project documentation in English, as required by [`AGENTS.md`](../../../AGENTS.md).
- `bun fmt` is the formatter for TypeScript, TSX, CSS, HTML, JSON, YAML, and Markdown. It replaces
  Prettier; settings live in [`bunfig.toml`](../../../bunfig.toml) (`[fmt]`), and ignored paths live
  in [`.prettierignore`](../../../.prettierignore) (Bun reads that file by default).
- Format everything with `bun run format`; check everything with `bun run check:format`.
- `bun run check:md` runs `bun run check:format` and then `markdownlint-cli2`, so a single command
  covers formatting and Markdown rules. The Markdown workflow and the CI lint job run it.
- Run `bun run check:md` before opening or updating a pull request.
- Generated files keep their generator's exact output and are listed in `.prettierignore`
  (`apps/ui-landing/src/generated-library-reference.ts`,
  `packages/ui-tokens/generated/tokens.json`); never format them by hand.
- `bun fmt --staged` formats only staged files when committing in a hurry, and `bun fmt --changed`
  limits the run to files that differ from the base branch.
