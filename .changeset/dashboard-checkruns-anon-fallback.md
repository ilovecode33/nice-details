---
"@ilovecode33/dev-dashboard": patch
---

Retry check-runs fetches unauthenticated when the configured token is rejected: fine-grained PATs
have no `Checks` repository permission (that permission exists only for GitHub Apps), so a
least-privilege dashboard token (Metadata/Pull requests/Issues read-only) gets a 403 from
`GET /commits/{sha}/check-runs` despite this repo being public — and public check-runs answer
without authentication. ETag cache entries are now keyed separately for authenticated vs anonymous
responses.
