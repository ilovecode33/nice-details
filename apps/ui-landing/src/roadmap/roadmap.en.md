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
  [Breadcrumb](/reference/Breadcrumb), [TabBar](/reference/TabBar), [List](/reference/List),
  [ListRow](/reference/ListRow), [Disclosure](/reference/Disclosure),
  [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge),
  [ProgressBar](/reference/ProgressBar), [EmptyState](/reference/EmptyState)

### `UIFoundation` Composition Flow

```mermaid
flowchart TD
  Entry["UIFoundation\nstyles.css tokens + base reset"]:::primary
  subgraph Composition["Managed Composition Layers"]
    Theme["ThemeProvider\ngallery.theme → data-theme"]:::accent
    Accent["AccentProvider\ngallery.accent → --accent* tokens"]:::accent
    Locale["LocaleContext.Provider\nui.locale + dictionaries → html lang"]:::accent
  end
  Surface["ui-foundation container\nselection & field scope"]
  Hooks["Consumer Hooks\nuseTheme · useAccent · useLocale"]:::accent
  App(["App & @ilovecode33/ui Components"]):::primary

  Entry ==> Theme
  Theme --> Accent
  Accent --> Locale
  Locale --> Surface
  Surface ==> App
  Locale -.->|context| Hooks
  Hooks -.-> App
```

### Next T0 Improvements

| Component                                                           | Current Status                                    | Planned Polish                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Sheet](/reference/Sheet)                                           | Stable; drag-to-dismiss and animated exit         | Desktop enter/exit animation parity, nested sheet focus restoration, sticky footer slot |
| [Select](/reference/Select)                                         | Stable; custom listbox with drag and keyboard nav | Type-ahead search, grouped option headers, multi-select mode                            |
| [DatePicker](/reference/DatePicker)                                 | Basic native date input wrapper                   | Custom calendar popover, min/max presets, date-range selection                          |
| [NumberField](/reference/NumberField)                               | Basic numeric input                               | Prefix/suffix units, locale-aware formatting, clear min/max clamping feedback           |
| [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea) | Stable base inputs                                | Character counter, password visibility toggle, auto-growing `TextArea` height           |
| [Toast](/reference/Toast)                                           | Single toast with optional Undo action            | Stacked multi-toast queue and swipe-to-dismiss gesture                                  |

## T1 — Rich Interaction & Surfaces

Components that elevate everyday workflows with contextual overlays, tactile controls, and ambient
visual layers.

| Component                                                                                                                                              | Current Status                            | Planned Polish                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------- |
| [Popover](/reference/Popover)                                                                                                                          | Click-triggered anchored surface          | Viewport collision auto-flip, directional arrow, companion `Tooltip` variant |
| [ActionSheet](/reference/ActionSheet)                                                                                                                  | Action list with destructive styling      | Grouped sections, per-item icons, long-list scroll container                 |
| [NavBar](/reference/NavBar)                                                                                                                            | Static top bar with back & trailing slots | Scroll-linked condensed title transition, breadcrumb trail support           |
| [Stepper](/reference/Stepper) & [SliderRow](/reference/SliderRow)                                                                                      | Single-value numeric controls             | Hold-to-repeat stepping, dual-thumb range slider, discrete tick marks        |
| [Chip](/reference/Chip)                                                                                                                                | Toggleable filter chip                    | Removable dismiss button (`onRemove`), leading avatar/icon slot              |
| [Watermark](/reference/Watermark)                                                                                                                      | Diagonal repeating text & corner badge    | Custom rotation angle, multi-column tile density, image/logo watermark mode  |
| [Stat](/reference/Stat) & [StatusStat](/reference/StatusStat)                                                                                          | Metric & status readouts                  | Delta trend indicator, compact horizontal layout                             |
| [ActivityIndicator](/reference/ActivityIndicator) & [Skeleton](/reference/Skeleton)                                                                    | Loading spinner & block placeholder       | Determinate circular progress, card and list skeleton presets                |
| [GlassSurface](/reference/GlassSurface), [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable), [PressGlow](/reference/PressGlow) | Interactive glass & motion surfaces       | Unified elevation scale and reduced-transparency fallback tokens             |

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
- **Breadcrumbs & Pagination** — Structured navigation aids for deeper hierarchies and paged lists.
- **ContextMenu** — Right-click and long-press contextual menu anchored to the pointer.
- **FileDropzone** — Drag-and-drop file uploader with MIME filtering, size validation, and upload
  progress.
