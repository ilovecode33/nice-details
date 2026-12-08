# Komponenten-Roadmap

Diese Roadmap ordnet alle Komponenten aus `@ilovecode33/ui` in drei Prioritätsstufen — **T0**,
**T1** und **T2** — damit klar ist, was heute produktionsreif ist und was als Nächstes vertieft
wird. Klicke auf einen Komponentennamen, um direkt zur Live-API-Referenz zu springen.

## Stufenübersicht

| Stufe  | Fokus                                                                        | Aktueller Stand                                                       |
| ------ | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **T0** | Kern-Layout, Eingaben, Auswahl, Navigation, Overlays und Design-Theming      | In allen Apps produktiv im Einsatz; Feinschliff für häufige Randfälle |
| **T1** | Reichhaltige Interaktion, kontextuelle Overlays, Indikatoren und Oberflächen | Produktiv nutzbar; Ausbau von Varianten und Komfortfunktionen         |
| **T2** | Spezialisierte Medienmodule und neu geplante Komponenten                     | Frühe bzw. geplante Meilensteine                                      |

## T0 — Kernbausteine

Die täglichen Grundlagen jeder Anwendung. Die meisten T0-Komponenten sind bereits stabil; die
offenen Punkte schließen die wichtigsten Lücken im Alltag. Alle verfügbaren T0-Komponenten lassen
sich direkt in der [T0-Live-Vorschau →](/roadmap/t0) interaktiv ausprobieren.

### Heute einsatzbereit

- **Basis & Erscheinungsbild**: [UIFoundation](/reference/UIFoundation),
  [ThemeProvider](/reference/ThemeProvider), [AccentProvider](/reference/AccentProvider),
  [ThemeSwitcher](/reference/ThemeSwitcher), [AccentSwitcher](/reference/AccentSwitcher),
  [PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)
- **Layout & Aktionen**: [Button](/reference/Button), [Card](/reference/Card),
  [Stack](/reference/Stack), [Row](/reference/Row), [Divider](/reference/Divider)
- **Formulare & Auswahl**: [Field](/reference/Field), [FormField](/reference/FormField),
  [SearchBar](/reference/SearchBar), [Segmented](/reference/Segmented), [Switch](/reference/Switch),
  [Checkbox](/reference/Checkbox), [RadioGroup](/reference/RadioGroup)
- **Navigation & Feedback**: [DockNavigation](/reference/DockNavigation),
  [Breadcrumb](/reference/Breadcrumb), [TabBar](/reference/TabBar), [List](/reference/List),
  [ListRow](/reference/ListRow), [Disclosure](/reference/Disclosure),
  [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge),
  [ProgressBar](/reference/ProgressBar), [EmptyState](/reference/EmptyState)

### `UIFoundation`-Kompositionsfluss

```mermaid
flowchart TD
  Entry["UIFoundation\nstyles.css Tokens + Basis-Reset"]:::primary
  subgraph Composition["Verwaltete Kompositionsebenen"]
    Theme["ThemeProvider\ngallery.theme → data-theme"]:::accent
    Accent["AccentProvider\ngallery.accent → --accent* Tokens"]:::accent
    Locale["LocaleContext.Provider\nui.locale + Wörterbücher → html lang"]:::accent
  end
  Surface["ui-foundation Container\nAuswahl- & Feld-Bereich"]
  Hooks["Consumer-Hooks\nuseTheme · useAccent · useLocale"]:::accent
  App(["App & @ilovecode33/ui Komponenten"]):::primary

  Entry ==> Theme
  Theme --> Accent
  Accent --> Locale
  Locale --> Surface
  Surface ==> App
  Locale -.->|Kontext| Hooks
  Hooks -.-> App
```

### Nächste T0-Verbesserungen

| Komponente                                                          | Aktueller Stand                                         | Geplanter Ausbau                                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [Sheet](/reference/Sheet)                                           | Stabil; Wisch-Schließen und animierter Ausstieg         | Desktop-Übergänge angleichen, Fokus-Wiederherstellung bei verschachtelten Sheets, fixer Footer-Slot |
| [Select](/reference/Select)                                         | Stabil; eigene Listbox mit Ziehen und Tastatursteuerung | Tastatursuche beim Tippen, Optionsgruppen-Überschriften, Mehrfachauswahl                            |
| [DatePicker](/reference/DatePicker)                                 | Einfacher nativer Datums-Wrapper                        | Eigener Kalender-Popover, Schnellbereich-Vorgaben, Zeitraumauswahl                                  |
| [NumberField](/reference/NumberField)                               | Basis-Zahleneingabe                                     | Präfix-/Suffix-Einheiten, sprachabhängige Formatierung, klares Min/Max-Feedback                     |
| [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea) | Stabile Basiseingaben                                   | Zeichenzähler, Passwort-Umschalter, automatisch wachsende `TextArea`                                |
| [Toast](/reference/Toast)                                           | Einzelmeldung mit optionalem Rückgängig                 | Gestapelte Warteschlange und Wischen zum Schließen                                                  |

## T1 — Interaktion & Oberflächen

Komponenten für kontextuelle Overlays, feinfühlige Regler und visuelle Ebenen.

| Komponente                                                                                                                                             | Aktueller Stand                                   | Geplanter Ausbau                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------- |
| [Popover](/reference/Popover)                                                                                                                          | Verankertes Klick-Overlay                         | Automatisches Spiegeln am Bildschirmrand, Pfeilzeiger, `Tooltip`-Variante   |
| [ActionSheet](/reference/ActionSheet)                                                                                                                  | Aktionsliste mit destruktivem Stil                | Gruppierte Abschnitte, Symbole je Aktion, Scroll-Container für lange Listen |
| [NavBar](/reference/NavBar)                                                                                                                            | Statische Kopfleiste mit Zurück- und Aktions-Slot | Scroll-abhängige Titelkompaktierung und Breadcrumb-Unterstützung            |
| [Stepper](/reference/Stepper) & [SliderRow](/reference/SliderRow)                                                                                      | Einzelwert-Regler                                 | Halten zum Wiederholen, Zweifach-Bereichsregler, diskrete Skalenmarken      |
| [Chip](/reference/Chip)                                                                                                                                | Umschaltbarer Filter-Chip                         | Entfernen-Aktion (`onRemove`), führendes Avatar-/Symbol-Slot                |
| [Watermark](/reference/Watermark)                                                                                                                      | Diagonales Text-Wasserzeichen mit Eck-Badge       | Anpassbarer Drehwinkel, mehrspaltige Kacheldichte, Bild-/Logo-Wasserzeichen |
| [Stat](/reference/Stat) & [StatusStat](/reference/StatusStat)                                                                                          | Kennzahlen- und Statusanzeigen                    | Trend-Delta-Anzeige und kompaktes Querformat                                |
| [ActivityIndicator](/reference/ActivityIndicator) & [Skeleton](/reference/Skeleton)                                                                    | Ladeanzeige und Block-Platzhalter                 | Bestimmter Kreisfortschritt sowie Karten- und Listen-Vorlagen               |
| [GlassSurface](/reference/GlassSurface), [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable), [PressGlow](/reference/PressGlow) | Interaktive Glas- und Bewegungsflächen            | Einheitliche Tiefenstufen und Fallback-Tokens bei reduzierter Transparenz   |

## T2 — Medien & Geplante Neuzugänge

Spezialisierte Medienkomponenten sowie neue Bausteine für kommende Meilensteine.

### Bestehende Medienkomponenten

| Komponente                                                                                            | Aktueller Stand                | Geplanter Ausbau                                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------- |
| [PhotoViewer](/reference/PhotoViewer)                                                                 | Vollbild-Bildansicht           | Pinch-Zoom, Doppeltipp-Zoom, Wisch-Navigation und Metadaten-Ansicht       |
| [PhotoGrid](/reference/PhotoGrid) & [Carousel](/reference/Carousel)                                   | Basis-Raster und Slide-Ansicht | Masonry-Layout, Blur-Up-Platzhalter und träges Einrasten                  |
| [Avatar](/reference/Avatar), [Thumbnail](/reference/Thumbnail), [AspectImage](/reference/AspectImage) | Basis-Medienbausteine          | Gestapelte `AvatarGroup`, Online-Statuspunkt, automatischer Bild-Fallback |

### Geplante neue Komponenten

- **CommandPalette** — Wiederverwendbare `⌘K` / `Ctrl+K` Schnellsuche und Befehlsauswahl mit
  gruppierten Treffern.
- **DataTable** — Sortierbare, responsive Tabelle mit fixem Kopf, Zeilenauswahl und
  Leer-/Ladezustand.
- **Accordion** — Abgestimmte Aufklapp-Gruppe im Einzel- oder Mehrfachmodus.
- **Breadcrumbs & Pagination** — Orientierungshilfen für tiefere Hierarchien und Seitenwechsel.
- **ContextMenu** — Kontextmenü per Rechtsklick oder langem Drücken am Zeiger.
- **FileDropzone** — Drag-and-Drop-Upload mit Typfilter, Größenprüfung und Fortschrittsanzeige.
