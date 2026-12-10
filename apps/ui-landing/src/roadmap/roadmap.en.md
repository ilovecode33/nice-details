# Component Roadmap

This roadmap tracks every component in `@ilovecode33/ui` across three priority tiers — **T0**,
**T1**, and **T2** — so it is clear what is production-ready today and what will be deepened next.
Click any component name to jump straight to its live API reference.

## Tier Overview

| Tier   | Focus                                                                  | Current Maturity                                             |
| ------ | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| **T0** | Core layout, inputs, selection, navigation, overlays, and appearance   | Widely used across apps; polishing high-frequency edge cases |
| **T1** | Rich interaction, contextual overlays, indicators, and visual surfaces | Working in production; expanding variants and ergonomics     |
| **T2** | Specialized media modules and net-new upcoming components              | Early / planned milestones                                   |

## T0 — Core Essentials

Foundational building blocks shared across every application. Most T0 components are already stable;
remaining items close the highest-impact usability gaps. Explore all ready components interactively
in the [T0 Live Showcase →](/roadmap/t0).

### Ready Today

- **Foundation & Appearance**: [UIFoundation](/reference/UIFoundation),
  [ThemeProvider](/reference/ThemeProvider), [AccentProvider](/reference/AccentProvider),
  [ThemeSwitcher](/reference/ThemeSwitcher), [AccentSwitcher](/reference/AccentSwitcher),
  [PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)
- **Layout & Actions**: [Button](/reference/Button), [Card](/reference/Card),
  [Stack](/reference/Stack), [Row](/reference/Row), [Divider](/reference/Divider)
- **Forms & Selection**: [Field](/reference/Field), [FormField](/reference/FormField),
  [SearchBar](/reference/SearchBar), [Segmented](/reference/Segmented), [Switch](/reference/Switch),
  [Checkbox](/reference/Checkbox), [RadioGroup](/reference/RadioGroup)
- **Navigation & Feedback**: [DockNavigation](/reference/DockNavigation),
  [Breadcrumb](/reference/Breadcrumb), [Disclosure](/reference/Disclosure),
  [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge),
  [ProgressBar](/reference/ProgressBar), [EmptyState](/reference/EmptyState)

### Next T0 Improvements

| Component                                                           | Current Status                                    | Planned Polish                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Sheet](/reference/Sheet)                                           | Stable; drag-to-dismiss and animated exit         | Desktop enter/exit animation parity, nested sheet focus restoration, sticky footer slot |
| [Select](/reference/Select)                                         | Stable; custom listbox with drag and keyboard nav | Type-ahead search, grouped option headers, multi-select mode                            |
| [DatePicker](/reference/DatePicker)                                 | Custom calendar popover & mobile sheet            | Quick range presets, `DateRangePicker`, `TimePicker`                                    |
| [NumberField](/reference/NumberField)                               | Numeric input with left/right step buttons        | Prefix/suffix units, locale-aware formatting, clear min/max clamping feedback           |
| [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea) | Stable base inputs                                | Character counter, password visibility toggle, auto-growing `TextArea` height           |
| [Toast](/reference/Toast)                                           | Single toast with optional Undo action            | Stacked multi-toast queue and swipe-to-dismiss gesture                                  |

## T1 — Rich Interaction & Surfaces

Components that elevate everyday workflows with contextual overlays, tactile controls, and ambient
visual layers.

| Component                                                                                                                                              | Current Status                                     | Planned Polish                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Popover](/reference/Popover)                                                                                                                          | Click-triggered anchored surface                   | Viewport collision auto-flip, directional arrow, companion `Tooltip` variant |
| [ActionSheet](/reference/ActionSheet) 🧪                                                                                                               | Experimental; action list with destructive styling | Grouped sections, per-item icons, long-list scroll container                 |
| [NavBar](/reference/NavBar) 🧪                                                                                                                         | Experimental; static top bar with back & trailing  | Scroll-linked condensed title transition, breadcrumb trail support           |
| [TabBar](/reference/TabBar) 🧪                                                                                                                         | Experimental; basic tab bar; not yet adopted       | Active indicator transition, badge alignment, overflow scrolling             |
| [List](/reference/List) 🧪 & [ListRow](/reference/ListRow) 🧪                                                                                          | Experimental; grouped list rows; not yet adopted   | Swipe actions, sticky section headers, multi-select mode                     |
| [SliderRow](/reference/SliderRow)                                                                                                                      | Single-value numeric slider                        | Dual-thumb range slider, discrete tick marks                                 |
| [Chip](/reference/Chip) 🧪                                                                                                                             | Experimental; toggleable filter chip               | Removable dismiss button (`onRemove`), leading avatar/icon slot              |
| [Watermark](/reference/Watermark) 🧪                                                                                                                   | Experimental; diagonal text & corner badge         | Custom rotation angle, multi-column tile density, image/logo watermark mode  |
| [Stat](/reference/Stat) 🧪 & [StatusStat](/reference/StatusStat) 🧪                                                                                    | Experimental; metric & status readouts             | Delta trend indicator, compact horizontal layout                             |
| [ActivityIndicator](/reference/ActivityIndicator) 🧪 & [Skeleton](/reference/Skeleton) 🧪                                                              | Experimental; loading spinner & block placeholder  | Determinate circular progress, card and list skeleton presets                |
| [GlassSurface](/reference/GlassSurface), [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable), [PressGlow](/reference/PressGlow) | Interactive glass & motion surfaces                | Unified elevation scale and reduced-transparency fallback tokens             |

## T2 — Specialized Media & Upcoming Components

Domain-specific media components to deepen over time, plus net-new components planned for future
releases.

### Existing Media Components

| Component                                                                                             | Current Status            | Planned Polish                                                              |
| ----------------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------- |
| [PhotoViewer](/reference/PhotoViewer)                                                                 | Fullscreen image overlay  | Pinch-to-zoom, double-tap zoom, swipe navigation, EXIF/metadata drawer      |
| [PhotoGrid](/reference/PhotoGrid) & [Carousel](/reference/Carousel)                                   | Basic grid & slide viewer | Masonry layout mode, blur-up placeholders, momentum swipe snapping          |
| [Avatar](/reference/Avatar), [Thumbnail](/reference/Thumbnail), [AspectImage](/reference/AspectImage) | Basic media primitives    | Stacked `AvatarGroup`, status presence dot, automatic broken-image fallback |

### Planned New Components

- **CommandPalette** — Reusable `⌘K` / `Ctrl+K` quick search and command launcher with grouped
  results and keyboard navigation.
- **DataTable** — Sortable, responsive table with sticky headers, row selection, and empty/loading
  states.
- **Accordion** — Coordinated multi-section disclosure group with single- or multi-expand modes.
- **Pagination** — Structured navigation aids for paged lists and long collections.
- **ContextMenu** — Right-click and long-press contextual menu anchored to the pointer.
- **FileDropzone** — Drag-and-drop file uploader with MIME filtering, size validation, and upload
  progress.

## Feature Matrix by Component

A cross-component view of the motion and material features shipped in `@ilovecode33/ui` today. A `●`
marks a built-in feature; a `—` means the component does not have it.

| Feature      | Meaning                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Drag deform  | Pointer drag stretches and squashes the surface through the shared `useDeform` engine.                        |
| Press bounce | Pressing squashes the control (`:active` scale) and it springs back on release with the shared spring easing. |
| Glow         | Accent halo, sheen, or spotlight on hover, press, or selection.                                               |
| Glass        | Frosted backdrop-blur material.                                                                               |
| Spring       | Spring-eased transitions for slides, pops, and entries/exits (overshoot easing, not just fading).             |

| Component                                                                                                                                                                                                                                                                                                                                                                                                     | Drag deform | Press bounce | Glow | Glass | Spring |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------: | :----------: | :--: | :---: | :----: |
| [UIFoundation](/reference/UIFoundation), [ThemeProvider](/reference/ThemeProvider), [AccentProvider](/reference/AccentProvider)                                                                                                                                                                                                                                                                               |      —      |      —       |  —   |   —   |   —    |
| [ThemeSwitcher](/reference/ThemeSwitcher)                                                                                                                                                                                                                                                                                                                                                                     |      ●      |      ●       |  ●   |   ●   |   ●    |
| [AccentSwitcher](/reference/AccentSwitcher)                                                                                                                                                                                                                                                                                                                                                                   |      —      |      ●       |  —   |   —   |   ●    |
| [PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)                                                                                                                                                                                                                                                                                                                                                 |      —      |      ●       |  —   |   —   |   —    |
| [Button](/reference/Button)                                                                                                                                                                                                                                                                                                                                                                                   |      ●      |      ●       |  ●   |   ●   |   ●    |
| [Card](/reference/Card)                                                                                                                                                                                                                                                                                                                                                                                       |      —      |      —       |  —   |   ●   |   —    |
| [Stack](/reference/Stack) / [Row](/reference/Row), [Divider](/reference/Divider)                                                                                                                                                                                                                                                                                                                              |      —      |      —       |  —   |   —   |   —    |
| [Field](/reference/Field), [FormField](/reference/FormField), [SearchBar](/reference/SearchBar)                                                                                                                                                                                                                                                                                                               |      —      |      —       |  —   |   —   |   —    |
| [Segmented](/reference/Segmented)                                                                                                                                                                                                                                                                                                                                                                             |      ●      |      ●       |  ●   |   ●   |   ●    |
| [Switch](/reference/Switch)                                                                                                                                                                                                                                                                                                                                                                                   |      —      |      ●       |  ●   |   ●   |   ●    |
| [Checkbox](/reference/Checkbox)                                                                                                                                                                                                                                                                                                                                                                               |      —      |      ●       |  ●   |   ●   |   —    |
| [RadioGroup](/reference/RadioGroup)                                                                                                                                                                                                                                                                                                                                                                           |      —      |      ●       |  ●   |   —   |   ●    |
| [DockNavigation](/reference/DockNavigation)                                                                                                                                                                                                                                                                                                                                                                   |      ●      |      —       |  ●   |   ●   |   ●    |
| [Breadcrumb](/reference/Breadcrumb)                                                                                                                                                                                                                                                                                                                                                                           |      —      |      ●       |  —   |   —   |   —    |
| [Disclosure](/reference/Disclosure), [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge)                                                                                                                                                                                                                                                                            |      —      |      —       |  —   |   —   |   —    |
| [ProgressBar](/reference/ProgressBar)                                                                                                                                                                                                                                                                                                                                                                         |      —      |      —       |  ●   |   ●   |   —    |
| [EmptyState](/reference/EmptyState)                                                                                                                                                                                                                                                                                                                                                                           |      —      |      —       |  —   |   —   |   —    |
| [Sheet](/reference/Sheet)                                                                                                                                                                                                                                                                                                                                                                                     |      —      |      —       |  —   |   ●   |   ●    |
| [Select](/reference/Select)                                                                                                                                                                                                                                                                                                                                                                                   |      —      |      ●       |  —   |   —   |   ●    |
| [DatePicker](/reference/DatePicker), [NumberField](/reference/NumberField), [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea), [Toast](/reference/Toast)                                                                                                                                                                                                                                    |      —      |      —       |  —   |   —   |   —    |
| [DateRangePicker](/reference/DateRangePicker), [Calendar](/reference/Calendar)                                                                                                                                                                                                                                                                                                                                |      —      |      ●       |  ●   |   ●   |   ●    |
| [Popover](/reference/Popover), [ActionSheet](/reference/ActionSheet), [NavBar](/reference/NavBar), [List](/reference/List) & [ListRow](/reference/ListRow), [SliderRow](/reference/SliderRow), [Chip](/reference/Chip), [Watermark](/reference/Watermark), [Stat](/reference/Stat) & [StatusStat](/reference/StatusStat), [ActivityIndicator](/reference/ActivityIndicator) & [Skeleton](/reference/Skeleton) |      —      |      —       |  —   |   —   |   —    |
| [TabBar](/reference/TabBar)                                                                                                                                                                                                                                                                                                                                                                                   |      —      |      —       |  —   |   ●   |   —    |
| [GlassSurface](/reference/GlassSurface)                                                                                                                                                                                                                                                                                                                                                                       |      ●      |      ●       |  ●   |   ●   |   —    |
| [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable)                                                                                                                                                                                                                                                                                                                                    |      ●      |      ●       |  ●   |   —   |   —    |
| [PressGlow](/reference/PressGlow)                                                                                                                                                                                                                                                                                                                                                                             |      ●      |      —       |  ●   |   —   |   —    |
| [PhotoViewer](/reference/PhotoViewer), [PhotoGrid](/reference/PhotoGrid) & [Carousel](/reference/Carousel), [Avatar](/reference/Avatar), [Thumbnail](/reference/Thumbnail), [AspectImage](/reference/AspectImage)                                                                                                                                                                                             |      —      |      —       |  —   |   —   |   —    |

Planned components (`CommandPalette`, `DataTable`, `Accordion`, `Pagination`, `ContextMenu`,
`FileDropzone`) are not listed because they do not exist yet.
