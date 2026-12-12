---
"@ilovecode33/dev-dashboard": patch
---

Let the dashboard Refresh button bypass the colo summary cache (`/api/summary?fresh=1` skips the
Cache API read but still rewrites it), so manual refresh actually revalidates GitHub state instead
of returning the ≤5-minute cached copy. The Cache API layer itself stays: with `GH_TOKEN` now
configured it is a latency/resilience cache rather than the primary rate-limit defence.
