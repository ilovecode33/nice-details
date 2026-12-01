---
"@ilovecode33/ui": minor
"@ilovecode33/okr-web": minor
---

Add **Settings → Backup → Export backup**: downloads one zip with everything the app stores on this
device — `okr.json` (objectives and key results), `preferences.json` (period/sort view, language,
theme, accent), `sync.json` (sync room and device name), `onboarding.json` (privacy consent) and a
`manifest.json` with the format version, export time and app version. A toast confirms the download.

The archive is a plain store-only zip written in the app (no new dependency) and named
`okr-backup-YYYYMMDD-HHmm.zip` in UTC. It contains the sync room key, so the row warns to keep the
file private; import is intentionally not part of this change. The privacy policy and help page
describe the export in all three locales.

`@ilovecode33/ui` also exports `ACCENT_STORAGE_KEY` next to the existing `THEME_STORAGE_KEY`, so a
host can read the stored accent without hardcoding the key.
