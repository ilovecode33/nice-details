# User-facing documents

Scope: the privacy policy, help, and open-source thanks pages in `apps/okr-web`. Apply this rule
whenever a change alters the behavior these pages describe.

These pages are product content, not developer documentation. Their text lives in the app i18n
dictionaries (`apps/okr-web/src/i18n.ts`) under `privacy.content`, `help.content`, and
`openSource.content`, in `en`, `zh-TW`, and `de`. `ReadonlyDocument` renders them through
`@ilovecode33/editor-core` in readonly mode; do not add a custom Markdown parser.

## Keep the pages current

Update the affected page in the same change as the behavior it describes, rather than in a later
cleanup:

- Stored fields, storage location, migrations, retention, or consent → privacy policy.
- Sync setup, room links, encryption, network access, or camera permissions → privacy policy and
  help.
- Navigation, page labels, settings entries, controls, or troubleshooting steps → help.
- Added, removed, or relicensed runtime dependencies → open-source thanks.

If a change only adjusts wording, keep it in the same release as the behavior it clarifies. Review
all three locales together so users never see a stale translation.

## Authoring requirements

- Keep the key sets identical across `en`, `zh-TW`, and `de`; the i18n parity test must pass.
- Write detailed plain prose, organized with `<h2>` sections and `<p>` / `<ul>` / `<li>` blocks. The
  Lexical root rejects bare text nodes, so never put raw text or Markdown at the root.
- Keep rules for developers and agents in this workspace and [`AGENTS.md`](../../../AGENTS.md); do
  not place design-principle text or slogans in these user-facing pages.
- Material changes to the privacy policy must bump `PRIVACY_POLICY_VERSION` in
  `apps/okr-web/src/onboarding.ts` so existing users are asked to consent again. Follow the
  versioned-record rules in [`02-data-migrations.md`](../03-architecture/02-data-migrations.md).

## Before merging

- Run the `okr-web` tests; update document assertions when the wording changes.
- Verify the rendered page in the browser (headings present, no console errors) and re-run
  `bun run format:md` / `bun run check:md` when documentation changed.
