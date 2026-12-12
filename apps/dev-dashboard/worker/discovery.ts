/**
 * Static discovery documents for agents/crawlers (served by the Worker so
 * they are guaranteed present): robots.txt policy and an llms.txt index
 * per https://llmstxt.org. Live data itself is at /api/summary[.md] — the
 * llms.txt file is an index, not a snapshot.
 */
export const ROBOTS_TXT = `User-agent: *
Allow: /
`;

export const LLMS_TXT = `# Dev Dashboard — ilovecode33/nice-details

> One public, read-only page that answers "what is running where" for the
> ilovecode33/nice-details repository: production environments, live
> per-branch preview resources (Cloudflare Workers / D1 / R2 / Pages
> grouped by branch/PR), open pull requests with check status, open
> GitHub issues (the repo's work queue), and insights derived
> server-side from that live state. No authentication. GET only.

This file is the discovery index for AI agents. The dashboard itself is a
JavaScript SPA, so do not rely on scraping the HTML — use the
machine-readable endpoints below, which expose identical data.

## Machine-readable data

- [Summary (JSON)](/api/summary): canonical full payload (apiVersion 1): production environments, branch groups, open PRs, open issues, insights.
- [Summary (Markdown)](/api/summary?format=md): the same summary rendered as Markdown for LLM context.
- [OpenAPI description](/api/openapi.json): OpenAPI 3.1 contract for every endpoint and field.
- [Health](/api/health): liveness only (no upstream calls).

## Focused endpoints

- [Pull requests](/api/pull-requests): open PRs only. Filter: \`?checks=failing|passing|pending|none\`, \`?q=text\`.
- [Issues](/api/issues): open GitHub issues (the requirements/todo work queue; PRs excluded). Filter: \`?label=type:chore\`, \`?author=<login>\`, \`?q=text\`. Empty \`labels[]\` means untriaged.
- [Production](/api/production): production environments only. Filter: \`?app=<appId>\`.
- [Insights](/api/insights): derived observations with stable \`id\` codes (e.g. \`d1-quota-pressure\`).
- [Branch groups](/api/groups): all resource groups. Single group: \`/api/groups/<slug>\` (404 lists available slugs).
- \`/api/summary?pr=<number>\`: that PR plus its branch group. \`/api/summary?checks=failing\`, \`?slug=<slug>\`, \`?q=<text>\` also work.
- \`/api/summary?section=production,pullRequests,insights\`: only those sections.

## Semantics worth knowing

- Branch groups carry \`kind\`: \`production\` and \`shared-preview\` are **permanent** (\`permanent: true\`, shown with a "Permanent" tag in the UI) — they exist independently of any PR and are never preview cleanup targets. \`branch\` groups are ephemeral per-PR previews.
- \`insights[]\` exist nowhere as documents: they are computed by joining live GitHub + Cloudflare state (failing checks, D1 quota pressure "9/10", orphaned preview groups whose PR closed, PRs without previews).
- Every section degrades independently: a GitHub failure appears once as \`githubError\`, an issues-only failure as \`issuesError\`, Cloudflare failures as \`cloudflare.errors[]\`; the rest of the payload stays usable. Treat missing/empty arrays together with those fields.
- Issue insights track queue hygiene: \`untriaged-issues\` (no labels) and \`stale-issues\` (not updated in 30+ days).
- Issues and PRs link both ways: \`pullRequests[].linkedIssueNumbers[]\` is parsed from the PR body (\`Refs\`/\`Closes\`/\`Fixes\`/\`Resolves #<n>\`, case-insensitive, sorted and deduped), and \`issues[].linkedPrNumbers[]\` is its reverse for issues currently open. Search either direction with \`?q=%23<number>\` (e.g. \`?q=%23204\`).
- \`generatedAt\` is when the payload was built. The Worker rebuilds at most every 5 minutes and serves \`ETag\` — revalidate with \`If-None-Match\` (304s are free). Add \`?fresh=1\` only when you truly need a rebuild right now.

## Examples

- \`curl -H "Accept: text/markdown" https://dev-dashboard.ilovecode33.fyi/api/summary\`
- \`curl "https://dev-dashboard.ilovecode33.fyi/api/pull-requests?checks=failing"\`
- \`curl "https://dev-dashboard.ilovecode33.fyi/api/issues?label=type:chore"\`
- \`curl "https://dev-dashboard.ilovecode33.fyi/api/groups/feat-ui-link-and-favicons"\`
- \`curl -H "Accept: text/markdown" https://dev-dashboard.ilovecode33.fyi/\` (root negotiates Markdown/JSON for non-browser agents)

## Human UI

- [Dev Dashboard](https://dev-dashboard.ilovecode33.fyi/): the SPA. Its footer links the same machine-readable resources.
`;
