# Persisted data and migrations

Scope: Project-wide: applies to every value any app or package in this repository writes to a
durable store (IndexedDB, Durable Object storage, `localStorage`, exported files, and encrypted sync
payloads).

## Why this rule exists

A production release cannot ask users to clear their browser or account data. Any change to a stored
shape therefore ships with a reader that understands the old shape and a migration that moves it
forward. Silent fallbacks are treated as data loss.

## Rules

1. **Additive optional fields do not need a version bump.** New optional fields are compatible when
   old readers ignore them and new readers tolerate their absence.
2. **Renaming, removing, or changing the meaning of a stored field requires a bump.** Bump the
   schema/database version constant, register the step in the migration map, and update the
   `version` literal in the stored type.
3. **Read through one schema parser.** Every persisted store reads documents through a single typed
   parser/migrator rather than casting raw JSON. Return a discriminated result (such as `ok`,
   `invalid`, or `newer`) with normalized output.
4. **Never overwrite data you cannot read.** A newer schema version from a future release is refused
   and surfaced to the user without overwriting storage. A corrupt value is copied to a backup key
   before falling back or resetting.
5. **Migrate once and write back.** When the reader reports a migrated record, persist the upgraded
   shape so older formats stop propagating.
6. **Old records stay readable.** Legacy or version-less records map cleanly from version 1; unknown
   future versions are never silently rewritten.
7. **Apply database schema upgrades cleanly.** When adding object stores or indexes, bump the
   database version constant and run the upgrade inside the persistence opener while keeping
   existing records intact.
8. **Test all three paths** for every stored-shape change: old shape → current, corrupt → backup +
   fallback, newer → refused without writes.
9. **Update the owning app/package README, the changeset, and the registry below** in the same pull
   request.

## Current versioned stores registry

| Store                                                 | Constant                         | Location                                    |
| ----------------------------------------------------- | -------------------------------- | ------------------------------------------- |
| OKR document (`okr-web` → `state` → `current`)        | `CURRENT_STATE_VERSION`          | `packages/okr-shared/src/schema.ts`         |
| Journal entry (`OKRState.journals[]`)                 | `CURRENT_JOURNAL_SCHEMA_VERSION` | `packages/okr-shared/src/journal/types.ts`  |
| Legacy localStorage document (`okr-web.state.v1`)     | `CURRENT_STATE_VERSION`          | `packages/okr-shared/src/storage.ts`        |
| Saved sync room (`sync-room`)                         | `SYNC_ROOM_VERSION`              | `apps/okr-web/src/storage.ts`               |
| Saved period/sort filters (`view`)                    | `VIEW_VERSION`                   | `apps/okr-web/src/storage.ts`               |
| First-run onboarding + privacy consent (`onboarding`) | `ONBOARDING_VERSION`             | `apps/okr-web/src/onboarding.ts`            |
| Durable Object room record (`room`)                   | `ROOM_RECORD_VERSION`            | `apps/okr-realtime/src/room.ts`             |
| IndexedDB database itself                             | `OKR_DATABASE_VERSION`           | `apps/okr-web/src/storage.ts`               |
| Gallery manifest (cat-gallery Worker → frontend)      | `CURRENT_MANIFEST_VERSION`       | `packages/image-gallery-r2/src/manifest.ts` |

Notes for encrypted sync payloads and derived values:

- `KeyResult.step` (progress-control increment) is an additive optional field on the OKR document;
  records written before it was introduced read as `5` and no version bump is needed.
- `OKRState.journals` and `DeletedItems.journals` are additive optional fields on state version 2;
  each `JournalEntry` carries its own `schemaVersion` (`CURRENT_JOURNAL_SCHEMA_VERSION = 1`) parsed
  by `parseJournalEntry` so future journal formats stay read-only instead of being overwritten.
- State version 2 removed the `unit` field from key results: values are plain numbers and any unit
  is written in the title. Version 1 records migrate on read by dropping `unit`, then the app writes
  the upgraded document back once.
- Opaque encrypted room payloads share the client document schema and migrate via `parseState` on
  the client.
- Purely derived fields recomputed on read never require a version bump.
- The gallery manifest evolves additively: readers tolerate newer versions (degraded best-effort
  rendering with per-variant fallbacks — thumb ↔ wall) instead of refusing the whole gallery; only a
  missing core shape (no `images` array) is invalid. Breaking shape changes ship as a new manifest
  version with a reader migration step in `parseManifest`, never by editing v1/v2 shapes in place.
  Refusing a readable newer payload is treated as data loss for display surfaces.

## Review checklist

- [ ] Does the change alter a stored field's name, type, or meaning?
- [ ] Is the matching version constant bumped and the migration registered?
- [ ] Does an existing record from the previous release still load?
- [ ] Is unreadable data preserved instead of replaced?
- [ ] Is a newer record never overwritten or silently ignored?
- [ ] Do tests cover old, corrupt, and newer records?
- [ ] Is the room payload still readable by the previous app release, or is the breaking change
      intentional and documented?
