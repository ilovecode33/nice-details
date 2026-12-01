---
"@ilovecode33/blog": minor
---

Turn the blog home page into a post list and add a second Markdown article, "Moving 567 tests from
Rstest to Bun's test runner". Posts are discovered from `src/posts/*.md` (newest first), take their
title from the document's first level-one heading, show a word-trimmed excerpt and the computed
reading time, and open at a `/posts/<slug>` route that renders the sanitized Markdown; unknown slugs
redirect to the list and the dock keeps Posts active on both routes.
