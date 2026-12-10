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
  [Breadcrumb](/reference/Breadcrumb), [Disclosure](/reference/Disclosure),
  [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge),
  [ProgressBar](/reference/ProgressBar), [EmptyState](/reference/EmptyState)

### Nächste T0-Verbesserungen

| Komponente                                                          | Aktueller Stand                                         | Geplanter Ausbau                                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [Sheet](/reference/Sheet)                                           | Stabil; Wisch-Schließen und animierter Ausstieg         | Desktop-Übergänge angleichen, Fokus-Wiederherstellung bei verschachtelten Sheets, fixer Footer-Slot |
| [Select](/reference/Select)                                         | Stabil; eigene Listbox mit Ziehen und Tastatursteuerung | Tastatursuche beim Tippen, Optionsgruppen-Überschriften, Mehrfachauswahl                            |
| [DatePicker](/reference/DatePicker)                                 | Eigener Kalender als Popover & mobiles Sheet            | Schnellbereich-Vorgaben, `DateRangePicker` und `TimePicker`                                         |
| [NumberField](/reference/NumberField)                               | Zahleneingabe mit Minus-/Plus-Tasten                    | Präfix-/Suffix-Einheiten, sprachabhängige Formatierung, klares Min/Max-Feedback                     |
| [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea) | Stabile Basiseingaben                                   | Zeichenzähler, Passwort-Umschalter, automatisch wachsende `TextArea`                                |
| [Toast](/reference/Toast)                                           | Einzelmeldung mit optionalem Rückgängig                 | Gestapelte Warteschlange und Wischen zum Schließen                                                  |

## T1 — Interaktion & Oberflächen

Komponenten für kontextuelle Overlays, feinfühlige Regler und visuelle Ebenen.

| Komponente                                                                                                                                             | Aktueller Stand                                         | Geplanter Ausbau                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------- |
| [Popover](/reference/Popover)                                                                                                                          | Verankertes Klick-Overlay                               | Automatisches Spiegeln am Bildschirmrand, Pfeilzeiger, `Tooltip`-Variante   |
| [ActionSheet](/reference/ActionSheet) 🧪                                                                                                               | Experimentell; Aktionsliste mit destruktivem Stil       | Gruppierte Abschnitte, Symbole je Aktion, Scroll-Container für lange Listen |
| [NavBar](/reference/NavBar) 🧪                                                                                                                         | Experimentell; statische Kopfleiste mit Zurück-Slot     | Scroll-abhängige Titelkompaktierung und Breadcrumb-Unterstützung            |
| [TabBar](/reference/TabBar) 🧪                                                                                                                         | Experimentell; Basis-Tab-Leiste, noch nicht im Einsatz  | Aktiv-Indikator-Übergang, Badge-Ausrichtung und horizontales Scrollen       |
| [List](/reference/List) 🧪 & [ListRow](/reference/ListRow) 🧪                                                                                          | Experimentell; gruppierte Listen, noch nicht im Einsatz | Wischaktionen, haftende Abschnittsüberschriften und Mehrfachauswahl         |
| [SliderRow](/reference/SliderRow)                                                                                                                      | Einzelwert-Schieberegler                                | Zweifach-Bereichsregler, diskrete Skalenmarken                              |
| [Chip](/reference/Chip) 🧪                                                                                                                             | Experimentell; umschaltbarer Filter-Chip                | Entfernen-Aktion (`onRemove`), führendes Avatar-/Symbol-Slot                |
| [Watermark](/reference/Watermark) 🧪                                                                                                                   | Experimentell; diagonales Text-Wasserzeichen            | Anpassbarer Drehwinkel, mehrspaltige Kacheldichte, Bild-/Logo-Wasserzeichen |
| [Stat](/reference/Stat) 🧪 & [StatusStat](/reference/StatusStat) 🧪                                                                                    | Experimentell; Kennzahlen- und Statusanzeigen           | Trend-Delta-Anzeige und kompaktes Querformat                                |
| [ActivityIndicator](/reference/ActivityIndicator) 🧪 & [Skeleton](/reference/Skeleton) 🧪                                                              | Experimentell; Ladeanzeige und Block-Platzhalter        | Bestimmter Kreisfortschritt sowie Karten- und Listen-Vorlagen               |
| [GlassSurface](/reference/GlassSurface), [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable), [PressGlow](/reference/PressGlow) | Interaktive Glas- und Bewegungsflächen                  | Einheitliche Tiefenstufen und Fallback-Tokens bei reduzierter Transparenz   |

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
- **Pagination** — Strukturierte Seitennavigation für lange Listen und Sammlungen.
- **ContextMenu** — Kontextmenü per Rechtsklick oder langem Drücken am Zeiger.
- **FileDropzone** — Drag-and-Drop-Upload mit Typfilter, Größenprüfung und Fortschrittsanzeige.

## Feature-Matrix pro Komponente

Quervergleich der Bewegungs- und Materialmerkmale, die `@ilovecode33/ui` heute ausliefert. `●`
bedeutet: vorhanden, `—` bedeutet: nicht vorhanden.

| Merkmal         | Bedeutung                                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| Drag-Verformung | Ziehen streckt und staucht die Fläche über die gemeinsame `useDeform`-Engine.                                    |
| Druck-Feder     | Drücken staucht das Element (`:active`-Skalierung); loslassen federt es mit dem gemeinsamen Feder-Easing zurück. |
| Leuchten        | Akzent-Halo, Glanz oder Spot bei Hover, Druck oder Auswahl.                                                      |
| Glas            | Mattierte Blur-Material.                                                                                         |
| Feder           | Feder-Easing für Übergänge (Overshoot, nicht nur Einblenden).                                                    |

| Komponente                                                                                                                                                                                                                                                                                                                                                                                                    | Drag-Verformung | Druck-Feder | Leuchten | Glas | Feder |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------: | :---------: | :------: | :--: | :---: |
| [UIFoundation](/reference/UIFoundation), [ThemeProvider](/reference/ThemeProvider), [AccentProvider](/reference/AccentProvider)                                                                                                                                                                                                                                                                               |        —        |      —      |    —     |  —   |   —   |
| [ThemeSwitcher](/reference/ThemeSwitcher)                                                                                                                                                                                                                                                                                                                                                                     |        ●        |      ●      |    ●     |  ●   |   ●   |
| [AccentSwitcher](/reference/AccentSwitcher)                                                                                                                                                                                                                                                                                                                                                                   |        —        |      ●      |    —     |  —   |   ●   |
| [PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)                                                                                                                                                                                                                                                                                                                                                 |        —        |      ●      |    —     |  —   |   —   |
| [Button](/reference/Button)                                                                                                                                                                                                                                                                                                                                                                                   |        ●        |      ●      |    ●     |  ●   |   ●   |
| [Card](/reference/Card)                                                                                                                                                                                                                                                                                                                                                                                       |        —        |      —      |    —     |  ●   |   —   |
| [Stack](/reference/Stack) / [Row](/reference/Row), [Divider](/reference/Divider)                                                                                                                                                                                                                                                                                                                              |        —        |      —      |    —     |  —   |   —   |
| [Field](/reference/Field), [FormField](/reference/FormField), [SearchBar](/reference/SearchBar)                                                                                                                                                                                                                                                                                                               |        —        |      —      |    —     |  —   |   —   |
| [Segmented](/reference/Segmented)                                                                                                                                                                                                                                                                                                                                                                             |        ●        |      ●      |    ●     |  ●   |   ●   |
| [Switch](/reference/Switch)                                                                                                                                                                                                                                                                                                                                                                                   |        —        |      ●      |    ●     |  ●   |   ●   |
| [Checkbox](/reference/Checkbox)                                                                                                                                                                                                                                                                                                                                                                               |        —        |      ●      |    ●     |  ●   |   —   |
| [RadioGroup](/reference/RadioGroup)                                                                                                                                                                                                                                                                                                                                                                           |        —        |      ●      |    ●     |  —   |   ●   |
| [DockNavigation](/reference/DockNavigation)                                                                                                                                                                                                                                                                                                                                                                   |        ●        |      —      |    ●     |  ●   |   ●   |
| [Breadcrumb](/reference/Breadcrumb)                                                                                                                                                                                                                                                                                                                                                                           |        —        |      ●      |    —     |  —   |   —   |
| [Disclosure](/reference/Disclosure), [AlertDialog](/reference/AlertDialog), [Banner](/reference/Banner), [Badge](/reference/Badge)                                                                                                                                                                                                                                                                            |        —        |      —      |    —     |  —   |   —   |
| [ProgressBar](/reference/ProgressBar)                                                                                                                                                                                                                                                                                                                                                                         |        —        |      —      |    ●     |  ●   |   —   |
| [EmptyState](/reference/EmptyState)                                                                                                                                                                                                                                                                                                                                                                           |        —        |      —      |    —     |  —   |   —   |
| [Sheet](/reference/Sheet)                                                                                                                                                                                                                                                                                                                                                                                     |        —        |      —      |    —     |  ●   |   ●   |
| [Select](/reference/Select)                                                                                                                                                                                                                                                                                                                                                                                   |        —        |      ●      |    —     |  —   |   ●   |
| [DatePicker](/reference/DatePicker), [NumberField](/reference/NumberField), [TextInput](/reference/TextInput) & [TextArea](/reference/TextArea), [Toast](/reference/Toast)                                                                                                                                                                                                                                    |        —        |      —      |    —     |  —   |   —   |
| [DateRangePicker](/reference/DateRangePicker), [Calendar](/reference/Calendar)                                                                                                                                                                                                                                                                                                                                |        —        |      ●      |    ●     |  ●   |   ●   |
| [Popover](/reference/Popover), [ActionSheet](/reference/ActionSheet), [NavBar](/reference/NavBar), [List](/reference/List) & [ListRow](/reference/ListRow), [SliderRow](/reference/SliderRow), [Chip](/reference/Chip), [Watermark](/reference/Watermark), [Stat](/reference/Stat) & [StatusStat](/reference/StatusStat), [ActivityIndicator](/reference/ActivityIndicator) & [Skeleton](/reference/Skeleton) |        —        |      —      |    —     |  —   |   —   |
| [TabBar](/reference/TabBar)                                                                                                                                                                                                                                                                                                                                                                                   |        —        |      —      |    —     |  ●   |   —   |
| [GlassSurface](/reference/GlassSurface)                                                                                                                                                                                                                                                                                                                                                                       |        ●        |      ●      |    ●     |  ●   |   —   |
| [FloatingBar](/reference/FloatingBar), [Deformable](/reference/Deformable)                                                                                                                                                                                                                                                                                                                                    |        ●        |      ●      |    ●     |  —   |   —   |
| [PressGlow](/reference/PressGlow)                                                                                                                                                                                                                                                                                                                                                                             |        ●        |      —      |    ●     |  —   |   —   |
| [PhotoViewer](/reference/PhotoViewer), [PhotoGrid](/reference/PhotoGrid) & [Carousel](/reference/Carousel), [Avatar](/reference/Avatar), [Thumbnail](/reference/Thumbnail), [AspectImage](/reference/AspectImage)                                                                                                                                                                                             |        —        |      —      |    —     |  —   |   —   |

Geplante Komponenten (`CommandPalette`, `DataTable`, `Accordion`, `Pagination`, `ContextMenu`,
`FileDropzone`) existieren noch nicht und sind nicht aufgeführt.
