# Code design and review

Scope: Project-agnostic: any architecture, design, or code review in this repository.

Judge a design from first principles, not from habit. Work through the layers in order and triage
every finding as **must** (broken if absent), **should** (best practice, may trade off), or
**won't** (deliberately not done). A finding list without triage has no priorities.

1. **Purpose.** State in one sentence what the code or module is for and who it serves. If that
   sentence cannot be written, stop — the design is not understood yet. Define success and failure
   before discussing implementation.
2. **Invariants.** Split the system into what does not change (domain rules, data essence), what
   changes (requirements, UI), and what comes from outside (third-party services, platform limits).
   Invariants belong at the bottom, changeable code at the edges, external dependencies behind a
   boundary. A design that mixes these layers is wrong by construction.
3. **Dependency direction.** Dependencies flow one way: upper layers depend on lower ones, lower
   layers never know about upper ones. Flag cycles, reverse dependencies, and upper layers reaching
   past the middle layer directly to the bottom. Measure coupling by blast radius: count how many
   modules one change touches — a wide blast radius means the boundary is wrong.
4. **State and data flow.** Every state has exactly one source of truth and is visible in the UI
   (see [01-design-principles](../01-design/01-design-principles.md)). Data flows one way (events
   up, data down); flag two-way writes and scattered caches. For durable data, state who creates it,
   who destroys it, and how old records stay readable (see
   [02-data-migrations](./02-data-migrations.md)).
5. **Change pressure.** Test the design with three future changes: a new feature, swapping one
   external dependency, and ten times the data. Cheap changes mean the boundaries match the
   concepts; changes that touch many unrelated places mean a concept was not captured. A plan is
   reasonable when its milestones match the roadmap and its risks are listed in priority order.
6. **Red flags.** God classes and god functions, boolean-flag explosions, special cases for a single
   caller, the same thing written three ways, rules buried in UI code instead of the layer that owns
   them. Every layer needs a one-sentence reason for not being somewhere else.

**Ordering the verdict.** Fix all musts first — these are acceptance criteria. Schedule shoulds
where the trade-off is worth it. Record won'ts explicitly so known pain is a decision, not an
oversight. A good design covers the most change with the fewest concepts, and the cost of the next
change is predictable.
