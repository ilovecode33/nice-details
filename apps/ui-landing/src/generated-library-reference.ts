// Generated from @ilovecode33/ui exports and standalone examples in src/examples/. Do not edit by hand.
type LibraryPropDoc = { name: string; type: string; optional: boolean; description: string };
type LibraryParameterDoc = LibraryPropDoc & { options: LibraryPropDoc[] };
export type LibraryReferenceEntry = { name: string; kind: 'component' | 'hook'; description: string; returnType: string; parameters: LibraryParameterDoc[]; props: LibraryPropDoc[]; nativeElement?: 'button' | 'input' | 'textarea' | 'html'; example: string };
export const LIBRARY_REFERENCE: LibraryReferenceEntry[] = [
  {
    "name": "AccentProvider",
    "kind": "component",
    "description": "Provides the active accent and optional personalized custom accent to descendants via context.\nRestores a saved accent on mount (falling back to `defaultAccent`) and persists\nchanges to localStorage and the `data-accent` attribute. Palette variables are set\non <html> before paint so a restored accent never flashes the default color.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ children: ReactNode; defaultAccent?: Accent; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "defaultAccent",
            "type": "\"warmth\" | \"serenity\" | \"growth\" | \"gentle\" | \"vitality\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "defaultAccent",
        "type": "\"warmth\" | \"serenity\" | \"growth\" | \"gentle\" | \"vitality\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { AccentProvider, AccentSwitcher } from \"@ilovecode33/ui\";\n\nexport function AccentProviderExample() {\n  return (\n    <AccentProvider defaultAccent=\"serenity\">\n      <AccentSwitcher />\n    </AccentProvider>\n  );\n}"
  },
  {
    "name": "AccentSwitcher",
    "kind": "component",
    "description": "Renders a Select for choosing an accent by meaning or building a personalized palette,\nbound to AccentProvider state. Each preset shows a swatch from the currently resolved theme,\nand choosing Personalized opens the guided palette builder modal.\nAll visible labels come from `labels`, with English defaults.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ labels?: AccentSwitcherLabels; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "labels",
            "type": "AccentSwitcherLabels | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "labels",
        "type": "AccentSwitcherLabels | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { AccentSwitcher } from \"@ilovecode33/ui\";\n\nexport function AccentSwitcherExample() {\n  return <AccentSwitcher />;\n}"
  },
  {
    "name": "ActionSheet",
    "kind": "component",
    "description": "Renders a bottom sheet of actions with a separate cancel button.\nControlled by `open`; Escape, scrim click, cancel, and action selection all close\nit (the action's `onSelect` runs before `onClose`). Destructive actions are styled\ndistinctly. Labels come from props, with `cancelLabel` defaulting to \"Cancel\".",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "options",
        "type": "{ open: boolean; onClose: () => void; title: string; actions: ActionItem[]; cancelLabel?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "open",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "title",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "actions",
            "type": "ActionItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "cancelLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "open",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "title",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "actions",
        "type": "ActionItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "cancelLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { ActionSheet, Button } from \"@ilovecode33/ui\";\n\nexport function ActionSheetExample() {\n  const [open, setOpen] = useState(false);\n\n  return (\n    <>\n      <Button variant=\"secondary\" onClick={() => setOpen(true)}>\n        More actions\n      </Button>\n      <ActionSheet\n        open={open}\n        onClose={() => setOpen(false)}\n        title=\"Album options\"\n        actions={[\n          { label: \"Share link\", onSelect: () => setOpen(false) },\n          { label: \"Delete album\", destructive: true, onSelect: () => setOpen(false) },\n        ]}\n      />\n    </>\n  );\n}"
  },
  {
    "name": "ActivityIndicator",
    "kind": "component",
    "description": "Renders an indeterminate loading spinner for waits of unknown duration.\nUses `role=\"status\"` with an accessible name while the visual ring is hidden from\nassistive tech. `label` supplies that name and defaults to \"Loading\".",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { ActivityIndicator } from \"@ilovecode33/ui\";\n\nexport function ActivityIndicatorExample() {\n  return <ActivityIndicator label=\"Syncing changes\" />;\n}"
  },
  {
    "name": "AlertDialog",
    "kind": "component",
    "description": "Renders a modal confirmation dialog on the shared Sheet surface.\nControlled by `open`; Escape, scrim click, and cancel call `onClose`, while confirm\nruns `onConfirm` first. `destructive` switches the confirm button to the danger style.\nLabels come from props, with \"Confirm\" and \"Cancel\" as English defaults.",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "options",
        "type": "{ open: boolean; onClose: () => void; title: string; message: ReactNode; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; onConfirm: () => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "open",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "title",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "message",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "confirmLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "cancelLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "destructive",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onConfirm",
            "type": "() => void",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "open",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "title",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "message",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "confirmLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "cancelLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "destructive",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onConfirm",
        "type": "() => void",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { AlertDialog, Button } from \"@ilovecode33/ui\";\n\nexport function AlertDialogExample() {\n  const [open, setOpen] = useState(false);\n\n  return (\n    <>\n      <Button variant=\"destructive\" onClick={() => setOpen(true)}>\n        Delete draft\n      </Button>\n      <AlertDialog\n        open={open}\n        onClose={() => setOpen(false)}\n        title=\"Delete draft?\"\n        message=\"This removes the unsaved draft from your device.\"\n        confirmLabel=\"Delete\"\n        destructive\n        onConfirm={() => setOpen(false)}\n      />\n    </>\n  );\n}"
  },
  {
    "name": "AspectImage",
    "kind": "component",
    "description": "Renders a lazily loaded image inside a box with a fixed aspect ratio.\nWithout `src` it shows `children` as a labelled `role=\"img\"` placeholder (for example\nan emoji); native images fall back to an empty `alt`. `ratio` defaults to \"4 / 3\"\nand `style` is merged after it, so callers can override the layout.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ src?: string; alt?: string; ratio?: string; style?: CSSProperties; children?: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "src",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "alt",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "ratio",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "style",
            "type": "CSSProperties | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "src",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "alt",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "ratio",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "style",
        "type": "CSSProperties | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { AspectImage } from \"@ilovecode33/ui\";\n\nexport function AspectImageExample() {\n  return <AspectImage src=\"/photos/coast.jpg\" alt=\"Morning coastline\" ratio=\"16 / 9\" />;\n}"
  },
  {
    "name": "Avatar",
    "kind": "component",
    "description": "Renders a circular avatar with an image or an initials fallback.\nInitials take the first letter of up to two space-separated parts of `name`,\nuppercased. The wrapper is labelled `role=\"img\"` and images use an empty `alt`\nbecause `name` already provides the accessible label. `size` defaults to \"default\".",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ name: string; src?: string; size?: \"small\" | \"default\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "name",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "src",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "size",
            "type": "\"small\" | \"default\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "name",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "src",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "size",
        "type": "\"small\" | \"default\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Avatar } from \"@ilovecode33/ui\";\n\nexport function AvatarExample() {\n  return <Avatar name=\"Alex Lin\" />;\n}"
  },
  {
    "name": "Badge",
    "kind": "component",
    "description": "Renders a small inline badge for status or categorization.\n`tone` selects one of four visual variants and defaults to \"neutral\"; all content\ncomes from `children`, so the component builds in no user-facing text.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ children: ReactNode; tone?: \"neutral\" | \"accent\" | \"success\" | \"danger\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "tone",
            "type": "\"neutral\" | \"accent\" | \"success\" | \"danger\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "tone",
        "type": "\"neutral\" | \"accent\" | \"success\" | \"danger\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Badge } from \"@ilovecode33/ui\";\n\nexport function BadgeExample() {\n  return <Badge tone=\"success\">Synced</Badge>;\n}"
  },
  {
    "name": "Banner",
    "kind": "component",
    "description": "Renders an inline message banner with a tone-driven icon and role.\nThe action button appears only with `actionLabel`; the dismiss button appears only\nwith `onDismiss`. Labels come from props: `dismissLabel` defaults to \"Dismiss\" and\n`tone` defaults to \"info\".",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ tone?: FeedbackTone; message: string; actionLabel?: string; onAction?: () => void; onDismiss?: () => void; dismissLabel?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "tone",
            "type": "FeedbackTone | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "message",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "actionLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onAction",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onDismiss",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "dismissLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "tone",
        "type": "FeedbackTone | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "message",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "actionLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onAction",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onDismiss",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "dismissLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Banner } from \"@ilovecode33/ui\";\n\nexport function BannerExample() {\n  return (\n    <Banner\n      tone=\"info\"\n      message=\"Offline mode active. Changes will sync when reconnected.\"\n      actionLabel=\"Retry\"\n      onAction={() => {}}\n    />\n  );\n}"
  },
  {
    "name": "Breadcrumb",
    "kind": "component",
    "description": "Hierarchical location trail displaying ancestor routes and the current page.\nRenders links when `href` is provided, buttons when only `onClick` is provided,\nand marks the final item with `aria-current=\"page\"`.",
    "returnType": "JSX.Element | null",
    "parameters": [
      {
        "name": "options",
        "type": "BreadcrumbProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "readonly BreadcrumbItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": "Accessible label for the `<nav>` landmark. Defaults to `\"Breadcrumb\"`."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "readonly BreadcrumbItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": "Accessible label for the `<nav>` landmark. Defaults to `\"Breadcrumb\"`."
      }
    ],
    "example": "import { Breadcrumb } from \"@ilovecode33/ui\";\n\nexport function BreadcrumbExample() {\n  return (\n    <Breadcrumb\n      label=\"Page path\"\n      items={[\n        { id: \"gallery\", label: \"Gallery\", href: \"/\" },\n        { id: \"roadmap\", label: \"Roadmap\", href: \"/roadmap\" },\n        { id: \"current\", label: \"UIFoundation\" },\n      ]}\n    />\n  );\n}"
  },
  {
    "name": "Button",
    "kind": "component",
    "description": "Renders a pressable button with optional icon, variants, and deformation feedback.\nWith `haloPortal`, the whole button is portalled to `document.body` and tethered to a\ntransparent anchor placeholder so its glow cannot be clipped; `deform` keeps vertical\nscrolling while still allowing horizontal drag feedback. Text comes from `children`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "ButtonProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "variant",
            "type": "\"primary\" | \"secondary\" | \"destructive\" | \"plain\" | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\" | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "block",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Directional press/drag deformation. Disabled automatically under reduced motion."
          },
          {
            "name": "haloPortal",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Render the button on document.body with CSS Anchor Positioning so neither\nthe button nor its glow is clipped by a scrolling ancestor. A transparent\nplaceholder keeps the layout slot and acts as the anchor. Requires\nanchor-positioning browser support."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "variant",
        "type": "\"primary\" | \"secondary\" | \"destructive\" | \"plain\" | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "size",
        "type": "\"default\" | \"compact\" | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "icon",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "block",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Directional press/drag deformation. Disabled automatically under reduced motion."
      },
      {
        "name": "haloPortal",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Render the button on document.body with CSS Anchor Positioning so neither\nthe button nor its glow is clipped by a scrolling ancestor. A transparent\nplaceholder keeps the layout slot and acts as the anchor. Requires\nanchor-positioning browser support."
      }
    ],
    "nativeElement": "button",
    "example": "import { Button, Row } from \"@ilovecode33/ui\";\n\nexport function ButtonExample() {\n  return (\n    <Row>\n      <Button variant=\"primary\">Save changes</Button>\n      <Button variant=\"secondary\">Cancel</Button>\n    </Row>\n  );\n}"
  },
  {
    "name": "Calendar",
    "kind": "component",
    "description": "Month grid for picking a single date. Fully controlled through `value` /\n`onSelect`; `min`/`max` disable days outside the range. Roving focus follows\nthe WAI-ARIA grid pattern: arrows move by day or week, PageUp/PageDown by\nmonth (Shift for year), Home/End to the week edges. Month, weekday and date\nnames come from `Intl` for `locale`; chrome labels are props with English\ndefaults.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "CalendarProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "string",
            "optional": false,
            "description": "Selected date as `YYYY-MM-DD`; empty string means no selection."
          },
          {
            "name": "onSelect",
            "type": "(value: string) => void",
            "optional": false,
            "description": "Called with the picked `YYYY-MM-DD` date."
          },
          {
            "name": "range",
            "type": "DateRange | undefined",
            "optional": true,
            "description": "Optional highlighted inclusive date range (used by `DateRangePicker`)."
          },
          {
            "name": "onHoverDate",
            "type": "((iso: string | null) => void) | undefined",
            "optional": true,
            "description": "Called when pointer/focus hovers a day cell so range pickers can preview the span."
          },
          {
            "name": "min",
            "type": "string | undefined",
            "optional": true,
            "description": "Inclusive lower bound as `YYYY-MM-DD`."
          },
          {
            "name": "max",
            "type": "string | undefined",
            "optional": true,
            "description": "Inclusive upper bound as `YYYY-MM-DD`."
          },
          {
            "name": "locale",
            "type": "string | undefined",
            "optional": true,
            "description": "BCP 47 locale for month, weekday and date labels. Defaults to the `UIFoundation` locale, then `en`."
          },
          {
            "name": "weekStartsOn",
            "type": "number | undefined",
            "optional": true,
            "description": "Override the locale's first weekday (`0` Sunday … `6` Saturday)."
          },
          {
            "name": "onClear",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": "Shows a clear button that calls this handler."
          },
          {
            "name": "autoFocus",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Focus the active day on mount (used when the calendar opens in an overlay)."
          },
          {
            "name": "labels",
            "type": "CalendarLabels | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-label",
            "type": "string | undefined",
            "optional": true,
            "description": "Accessible name for the date grid."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "string",
        "optional": false,
        "description": "Selected date as `YYYY-MM-DD`; empty string means no selection."
      },
      {
        "name": "onSelect",
        "type": "(value: string) => void",
        "optional": false,
        "description": "Called with the picked `YYYY-MM-DD` date."
      },
      {
        "name": "range",
        "type": "DateRange | undefined",
        "optional": true,
        "description": "Optional highlighted inclusive date range (used by `DateRangePicker`)."
      },
      {
        "name": "onHoverDate",
        "type": "((iso: string | null) => void) | undefined",
        "optional": true,
        "description": "Called when pointer/focus hovers a day cell so range pickers can preview the span."
      },
      {
        "name": "min",
        "type": "string | undefined",
        "optional": true,
        "description": "Inclusive lower bound as `YYYY-MM-DD`."
      },
      {
        "name": "max",
        "type": "string | undefined",
        "optional": true,
        "description": "Inclusive upper bound as `YYYY-MM-DD`."
      },
      {
        "name": "locale",
        "type": "string | undefined",
        "optional": true,
        "description": "BCP 47 locale for month, weekday and date labels. Defaults to the `UIFoundation` locale, then `en`."
      },
      {
        "name": "weekStartsOn",
        "type": "number | undefined",
        "optional": true,
        "description": "Override the locale's first weekday (`0` Sunday … `6` Saturday)."
      },
      {
        "name": "onClear",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": "Shows a clear button that calls this handler."
      },
      {
        "name": "autoFocus",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Focus the active day on mount (used when the calendar opens in an overlay)."
      },
      {
        "name": "labels",
        "type": "CalendarLabels | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-label",
        "type": "string | undefined",
        "optional": true,
        "description": "Accessible name for the date grid."
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Calendar } from \"@ilovecode33/ui\";\n\nexport function CalendarExample() {\n  const [date, setDate] = useState(\"2026-06-30\");\n\n  return <Calendar value={date} onSelect={setDate} onClear={() => setDate(\"\")} />;\n}"
  },
  {
    "name": "Card",
    "kind": "component",
    "description": "Renders a container surface with an optional header and a content body.\nThe header is skipped unless `title` or `actions` is provided, so a `subtitle`\nalone is not rendered. `padded` defaults to true; extra props reach the `<section>`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "CardProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "title",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "subtitle",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "padded",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "title",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "subtitle",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "actions",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "padded",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Button, Card } from \"@ilovecode33/ui\";\n\nexport function CardExample() {\n  return (\n    <Card\n      title=\"Weekly summary\"\n      subtitle=\"Updated 5 minutes ago\"\n      actions={<Button variant=\"secondary\">Open</Button>}\n    >\n      <p>Three milestones are on track for Friday.</p>\n    </Card>\n  );\n}"
  },
  {
    "name": "Carousel",
    "kind": "component",
    "description": "Renders a snap-aligned, controlled horizontal carousel of `AspectImage` slides.\n`index`/`onIndexChange` drive state; arrow keys, nav buttons, and scrolling update it,\nwith bounds from `mediaReducer` and smooth scrolling via `scrollTo`. `label` and\n`labels` (previous/next) have English defaults; nav buttons disable at the ends.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ items: PhotoItem[]; index: number; onIndexChange: (index: number) => void; label?: string; labels?: { previous?: string; next?: string; }; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "PhotoItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "index",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "onIndexChange",
            "type": "(index: number) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "labels",
            "type": "{ previous?: string; next?: string; } | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "PhotoItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "index",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "onIndexChange",
        "type": "(index: number) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "labels",
        "type": "{ previous?: string; next?: string; } | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Carousel } from \"@ilovecode33/ui\";\n\nconst photos = [\n  { id: \"1\", alt: \"Sunrise over hills\", emoji: \"🌄\" },\n  { id: \"2\", alt: \"Ocean waves\", emoji: \"🌊\" },\n  { id: \"3\", alt: \"City skyline\", emoji: \"🏙️\" },\n];\n\nexport function CarouselExample() {\n  const [index, setIndex] = useState(0);\n\n  return <Carousel items={photos} index={index} onIndexChange={setIndex} label=\"Featured photos\" />;\n}"
  },
  {
    "name": "Checkbox",
    "kind": "component",
    "description": "Renders a controlled checkbox with field-state styling and a visible text label.\nA button with `role=\"checkbox\"` and synced `aria-checked` toggles `!checked` on click;\nthe control and its text share a `<label>`. `deform` adds press/drag feedback without\nblocking vertical scrolling. The label text comes from `label`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ checked: boolean; onChange: (checked: boolean) => void; label: string; deform?: boolean; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "checked",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(checked: boolean) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "checked",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(checked: boolean) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Checkbox } from \"@ilovecode33/ui\";\n\nexport function CheckboxExample() {\n  const [checked, setChecked] = useState(true);\n\n  return <Checkbox checked={checked} onChange={setChecked} label=\"Include archived items\" />;\n}"
  },
  {
    "name": "Chip",
    "kind": "component",
    "description": "Renders a compact chip whose `selected` state is mirrored to `aria-pressed`.\nThe chip stays controlled by the caller and `onClick` is optional; `label` supplies\nan optional accessible name. Visible content comes from `children`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ children: ReactNode; selected?: boolean; onClick?: () => void; label?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "selected",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onClick",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "selected",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onClick",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Chip } from \"@ilovecode33/ui\";\n\nexport function ChipExample() {\n  const [selected, setSelected] = useState(false);\n\n  return (\n    <Chip selected={selected} onClick={() => setSelected((prev) => !prev)}>\n      Favorites\n    </Chip>\n  );\n}"
  },
  {
    "name": "DatePicker",
    "kind": "component",
    "description": "Themed date picker: a field-style trigger that opens a month calendar. On\nwide viewports the calendar floats under the trigger; below 768px it opens in\na bottom `Sheet`. Controlled via `value` / `onChange` (`YYYY-MM-DD`, empty\nstring when cleared) or uncontrolled via `defaultValue`. Escape, outside\npress and picking a day close it and return focus to the trigger. `min` /\n`max` disable days; dates are formatted with `Intl` for `locale`, and all\nvisible chrome text comes from `placeholder`, `labels`, `dialogLabel` and\n`closeLabel` with English defaults.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "DatePickerProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "string | undefined",
            "optional": true,
            "description": "Controlled value as `YYYY-MM-DD`."
          },
          {
            "name": "defaultValue",
            "type": "string | undefined",
            "optional": true,
            "description": "Uncontrolled initial value as `YYYY-MM-DD`."
          },
          {
            "name": "onChange",
            "type": "((value: string) => void) | undefined",
            "optional": true,
            "description": "Called with the new `YYYY-MM-DD` value, or an empty string when cleared."
          },
          {
            "name": "min",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "max",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "disabled",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "placeholder",
            "type": "string | undefined",
            "optional": true,
            "description": "Shown while no date is selected. Defaults to \"Select date\"."
          },
          {
            "name": "clearable",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Allow clearing the selection from the calendar. Defaults to `true`."
          },
          {
            "name": "id",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "name",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "locale",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "weekStartsOn",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "labels",
            "type": "CalendarLabels | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "dialogLabel",
            "type": "string | undefined",
            "optional": true,
            "description": "Title of the mobile sheet and accessible name of the dialog. Defaults to \"Choose date\"."
          },
          {
            "name": "closeLabel",
            "type": "string | undefined",
            "optional": true,
            "description": "Label for the mobile sheet close button. Defaults to \"Close\"."
          },
          {
            "name": "aria-label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-labelledby",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-describedby",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-invalid",
            "type": "boolean | \"true\" | \"false\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "string | undefined",
        "optional": true,
        "description": "Controlled value as `YYYY-MM-DD`."
      },
      {
        "name": "defaultValue",
        "type": "string | undefined",
        "optional": true,
        "description": "Uncontrolled initial value as `YYYY-MM-DD`."
      },
      {
        "name": "onChange",
        "type": "((value: string) => void) | undefined",
        "optional": true,
        "description": "Called with the new `YYYY-MM-DD` value, or an empty string when cleared."
      },
      {
        "name": "min",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "max",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "disabled",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "placeholder",
        "type": "string | undefined",
        "optional": true,
        "description": "Shown while no date is selected. Defaults to \"Select date\"."
      },
      {
        "name": "clearable",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Allow clearing the selection from the calendar. Defaults to `true`."
      },
      {
        "name": "id",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "name",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "locale",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "weekStartsOn",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "labels",
        "type": "CalendarLabels | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "dialogLabel",
        "type": "string | undefined",
        "optional": true,
        "description": "Title of the mobile sheet and accessible name of the dialog. Defaults to \"Choose date\"."
      },
      {
        "name": "closeLabel",
        "type": "string | undefined",
        "optional": true,
        "description": "Label for the mobile sheet close button. Defaults to \"Close\"."
      },
      {
        "name": "aria-label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-labelledby",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-describedby",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-invalid",
        "type": "boolean | \"true\" | \"false\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { DatePicker, FormField } from \"@ilovecode33/ui\";\n\nexport function DatePickerExample() {\n  const [date, setDate] = useState(\"2026-06-30\");\n\n  return (\n    <FormField label=\"Target date\">\n      <DatePicker id=\"target-date\" name=\"targetDate\" value={date} onChange={setDate} />\n    </FormField>\n  );\n}"
  },
  {
    "name": "DateRangePicker",
    "kind": "component",
    "description": "Themed date-range picker: a field-style trigger that opens a range calendar\nwith optional caller-supplied quick-range presets (e.g. 1 week, 1 month,\n2 months, 3 months). On wide viewports the picker floats anchored under the\ntrigger; below 768px it opens in a bottom `Sheet`. Controlled via `value` /\n`onChange` (`{ start, end }` as `YYYY-MM-DD`) or uncontrolled via\n`defaultValue`. Picking two dates or clicking a preset commits the range and\ncloses; Escape, outside press, and Clear work cleanly with English defaults\nfor all visible chrome labels.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "DateRangePickerProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "DateRange | undefined",
            "optional": true,
            "description": "Controlled inclusive date range (`YYYY-MM-DD`)."
          },
          {
            "name": "defaultValue",
            "type": "DateRange | undefined",
            "optional": true,
            "description": "Uncontrolled initial range."
          },
          {
            "name": "onChange",
            "type": "((value: DateRange) => void) | undefined",
            "optional": true,
            "description": "Called when a complete range is picked, a preset is chosen, or the range is cleared."
          },
          {
            "name": "presets",
            "type": "readonly DateRangePreset[] | undefined",
            "optional": true,
            "description": "Optional quick-range shortcuts such as 1 week, 1 month, 2 months, or 3 months."
          },
          {
            "name": "presetDirection",
            "type": "\"future\" | \"past\" | undefined",
            "optional": true,
            "description": "Default direction for relative `days`/`months` presets. Defaults to `\"future\"`."
          },
          {
            "name": "min",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "max",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "disabled",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "placeholder",
            "type": "string | undefined",
            "optional": true,
            "description": "Shown while no range is selected. Defaults to \"Select date range\"."
          },
          {
            "name": "rangeSeparator",
            "type": "string | undefined",
            "optional": true,
            "description": "Separator rendered between formatted start and end dates. Defaults to \"–\"."
          },
          {
            "name": "clearable",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Allow clearing the range from the calendar. Defaults to `true`."
          },
          {
            "name": "id",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "name",
            "type": "string | undefined",
            "optional": true,
            "description": "Emits an ISO 8601 interval (`start/end`) in a hidden form input when set."
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "locale",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "weekStartsOn",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "labels",
            "type": "CalendarLabels | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "presetsLabel",
            "type": "string | undefined",
            "optional": true,
            "description": "Accessible label for the preset button group. Defaults to \"Quick ranges\"."
          },
          {
            "name": "dialogLabel",
            "type": "string | undefined",
            "optional": true,
            "description": "Title of the mobile sheet and accessible name of the dialog. Defaults to \"Choose date range\"."
          },
          {
            "name": "closeLabel",
            "type": "string | undefined",
            "optional": true,
            "description": "Label for the mobile sheet close button. Defaults to \"Close\"."
          },
          {
            "name": "aria-label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-labelledby",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-describedby",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "aria-invalid",
            "type": "boolean | \"true\" | \"false\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "DateRange | undefined",
        "optional": true,
        "description": "Controlled inclusive date range (`YYYY-MM-DD`)."
      },
      {
        "name": "defaultValue",
        "type": "DateRange | undefined",
        "optional": true,
        "description": "Uncontrolled initial range."
      },
      {
        "name": "onChange",
        "type": "((value: DateRange) => void) | undefined",
        "optional": true,
        "description": "Called when a complete range is picked, a preset is chosen, or the range is cleared."
      },
      {
        "name": "presets",
        "type": "readonly DateRangePreset[] | undefined",
        "optional": true,
        "description": "Optional quick-range shortcuts such as 1 week, 1 month, 2 months, or 3 months."
      },
      {
        "name": "presetDirection",
        "type": "\"future\" | \"past\" | undefined",
        "optional": true,
        "description": "Default direction for relative `days`/`months` presets. Defaults to `\"future\"`."
      },
      {
        "name": "min",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "max",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "disabled",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "placeholder",
        "type": "string | undefined",
        "optional": true,
        "description": "Shown while no range is selected. Defaults to \"Select date range\"."
      },
      {
        "name": "rangeSeparator",
        "type": "string | undefined",
        "optional": true,
        "description": "Separator rendered between formatted start and end dates. Defaults to \"–\"."
      },
      {
        "name": "clearable",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Allow clearing the range from the calendar. Defaults to `true`."
      },
      {
        "name": "id",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "name",
        "type": "string | undefined",
        "optional": true,
        "description": "Emits an ISO 8601 interval (`start/end`) in a hidden form input when set."
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "locale",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "weekStartsOn",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "labels",
        "type": "CalendarLabels | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "presetsLabel",
        "type": "string | undefined",
        "optional": true,
        "description": "Accessible label for the preset button group. Defaults to \"Quick ranges\"."
      },
      {
        "name": "dialogLabel",
        "type": "string | undefined",
        "optional": true,
        "description": "Title of the mobile sheet and accessible name of the dialog. Defaults to \"Choose date range\"."
      },
      {
        "name": "closeLabel",
        "type": "string | undefined",
        "optional": true,
        "description": "Label for the mobile sheet close button. Defaults to \"Close\"."
      },
      {
        "name": "aria-label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-labelledby",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-describedby",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "aria-invalid",
        "type": "boolean | \"true\" | \"false\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { DateRangePicker } from \"@ilovecode33/ui\";\nimport type { DateRange, DateRangePreset } from \"@ilovecode33/ui-types\";\n\nconst RANGE_PRESETS: DateRangePreset[] = [\n  { label: \"1 week\", days: 7 },\n  { label: \"1 month\", months: 1 },\n  { label: \"2 months\", months: 2 },\n  { label: \"3 months\", months: 3 },\n];\n\nexport function DateRangePickerExample() {\n  const [range, setRange] = useState<DateRange>({\n    start: \"2026-08-18\",\n    end: \"2026-09-17\",\n  });\n\n  return (\n    <DateRangePicker\n      value={range}\n      onChange={setRange}\n      presets={RANGE_PRESETS}\n      placeholder=\"Select date range\"\n    />\n  );\n}"
  },
  {
    "name": "Deformable",
    "kind": "component",
    "description": "Wraps children in a div with drag-driven deformation and a press glow.\nPointer handling comes from `useDeform` and overrides conflicting props in `rest`;\ncaller `style` overrides the generated transform. When supplied, `onDragStateChange`\nis called in an effect on each deformation state change.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "HTMLAttributes<HTMLDivElement> & { max?: number; axis?: DeformAxis; enabled?: boolean; touchAction?: CSSProperties[\"touchAction\"]; longPressMs?: number; onGesture?: (snapshot: GestureSnapshot) => void; onDragStateChange?: (state: DeformState) => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "max",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "axis",
            "type": "DeformAxis | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "enabled",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "touchAction",
            "type": "Property.TouchAction | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "longPressMs",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onGesture",
            "type": "((snapshot: GestureSnapshot) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onDragStateChange",
            "type": "((state: DeformState) => void) | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "max",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "axis",
        "type": "DeformAxis | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "enabled",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "touchAction",
        "type": "Property.TouchAction | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "longPressMs",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onGesture",
        "type": "((snapshot: GestureSnapshot) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onDragStateChange",
        "type": "((state: DeformState) => void) | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Deformable } from \"@ilovecode33/ui\";\n\nexport function DeformableExample() {\n  return (\n    <Deformable axis=\"both\" max={10}>\n      <span>Press and drag</span>\n    </Deformable>\n  );\n}"
  },
  {
    "name": "Disclosure",
    "kind": "component",
    "description": "Renders a disclosure that toggles its content, backed by `DisclosureState`.\nControlled when `open` is provided; otherwise it keeps internal state seeded by\n`defaultOpen`. `onOpenChange` reports the next value in both modes. The body is\nmounted only while open and linked to the trigger via `aria-controls`/`aria-expanded`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ title: ReactNode; children: ReactNode; defaultOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "title",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "defaultOpen",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "open",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void) | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "title",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "defaultOpen",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "open",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onOpenChange",
        "type": "((open: boolean) => void) | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Disclosure } from \"@ilovecode33/ui\";\n\nexport function DisclosureExample() {\n  return (\n    <Disclosure title=\"Advanced options\">\n      <p>Keep automatic backups for the last 20 edits.</p>\n    </Disclosure>\n  );\n}"
  },
  {
    "name": "Divider",
    "kind": "component",
    "description": "Renders a thin horizontal rule separating content sections.\nExtra `HTMLAttributes` are forwarded to the `<hr>`; `className` is appended after\nthe component's own class. It carries no text or built-in labels.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "props",
        "type": "HTMLAttributes<HTMLHRElement>",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "nativeElement": "html",
    "example": "import { Divider, Stack } from \"@ilovecode33/ui\";\n\nexport function DividerExample() {\n  return (\n    <Stack gap=\"sm\">\n      <span>General</span>\n      <Divider />\n      <span>Security</span>\n    </Stack>\n  );\n}"
  },
  {
    "name": "DockNavigation",
    "kind": "component",
    "description": "Floating dock that collapses to a compact strip and expands into a wrapped\npanel, keeping the active item centred while collapsed. Collapse is controlled\nwhen `collapsed` is passed, otherwise tracked internally; the ref exposes\n`toggle`/`setCollapsed`. Item labels come from `items`; `label`, `collapseLabel`\nand `expandLabel` are props with English defaults.",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "props",
        "type": "DockNavigationProps & RefAttributes<DockNavigationHandle>",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "readonly DockItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "activeId",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onSelect",
            "type": "((id: string, event?: ReactMouseEvent<HTMLElement>) => void) | undefined",
            "optional": true,
            "description": "Receives the click event; drag selection calls it without one."
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapsible",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapsed",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Controlled collapse state."
          },
          {
            "name": "defaultCollapsed",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onCollapsedChange",
            "type": "((collapsed: boolean) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "expandLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "readonly DockItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "activeId",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onSelect",
        "type": "((id: string, event?: ReactMouseEvent<HTMLElement>) => void) | undefined",
        "optional": true,
        "description": "Receives the click event; drag selection calls it without one."
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapsible",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapsed",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Controlled collapse state."
      },
      {
        "name": "defaultCollapsed",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onCollapsedChange",
        "type": "((collapsed: boolean) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "expandLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { DockNavigation } from \"@ilovecode33/ui\";\n\nconst items = [\n  { id: \"home\", label: \"Home\" },\n  { id: \"library\", label: \"Library\" },\n  { id: \"settings\", label: \"Settings\" },\n];\n\nexport function DockNavigationExample() {\n  const [activeId, setActiveId] = useState(\"home\");\n\n  return (\n    <DockNavigation\n      items={items}\n      activeId={activeId}\n      onSelect={setActiveId}\n      label=\"Primary navigation\"\n    />\n  );\n}"
  },
  {
    "name": "EmptyState",
    "kind": "component",
    "description": "Placeholder shown when a collection has no items: an optional decorative icon\nhidden from assistive tech, a title and an optional detail line. All text is\nsupplied by the caller through props; there are no built-in label defaults.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ icon?: ReactNode; title: string; detail?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "icon",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "title",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "detail",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "icon",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "title",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "detail",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { EmptyState } from \"@ilovecode33/ui\";\n\nexport function EmptyStateExample() {\n  return <EmptyState title=\"No items yet\" detail=\"Create an album to start organizing photos.\" />;\n}"
  },
  {
    "name": "Field",
    "kind": "component",
    "description": "Inline `label` wrapper for compact form rows: a label, the control and an\noptional hint. All text is passed in via props; no labels are built in.\nClicking the label text names the row but does not activate a Select or a\nSwitch inside it — opening a menu or toggling from the caption is too easy\nto trigger by accident while scrolling.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label: string; hint?: string; children: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "hint",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "hint",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { Field, TextInput } from \"@ilovecode33/ui\";\n\nexport function FieldExample() {\n  return (\n    <Field label=\"Display name\" hint=\"Shown on shared boards\">\n      <TextInput id=\"display-name\" name=\"displayName\" placeholder=\"Alex Lin\" />\n    </Field>\n  );\n}"
  },
  {
    "name": "FloatingBar",
    "kind": "component",
    "description": "Floating glass surface hosting top/bottom/leading chrome above content (the\nhost reserves scroll space). Optional toggle controls collapse: controlled\nwhen `collapsed` is passed, otherwise internal, with `onCollapsedChange`\nalways notified. Deformation is on by default and reduced-motion aware; an\nowner that also needs the same gesture can subscribe with `onGesture` and pick\nits own `axis`/`touchAction`. `collapseLabel`/`expandLabel` default to English,\n`label` is caller-supplied.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ position?: \"top\" | \"bottom\" | \"leading\"; label?: string; className?: string; collapsible?: boolean; collapsed?: boolean; onCollapsedChange?: (collapsed: boolean) => void; collapseLabel?: string; expandLabel?: string; deform?: boolean; axis?: DeformAxis; touchAction?: CSSProperties[\"touchAction\"]; onGesture?: (snapshot: GestureSnapshot) => void; children: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "position",
            "type": "\"top\" | \"bottom\" | \"leading\" | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapsible",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapsed",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onCollapsedChange",
            "type": "((collapsed: boolean) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "collapseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "expandLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "axis",
            "type": "DeformAxis | undefined",
            "optional": true,
            "description": "Deform axis; defaults to both. Bars that slide horizontally use `x`."
          },
          {
            "name": "touchAction",
            "type": "Property.TouchAction | undefined",
            "optional": true,
            "description": "Overrides the axis-derived touch action, e.g. `pan-y` for a horizontal bar."
          },
          {
            "name": "onGesture",
            "type": "((snapshot: GestureSnapshot) => void) | undefined",
            "optional": true,
            "description": "Receives each gesture snapshot so another surface can share this gesture."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "position",
        "type": "\"top\" | \"bottom\" | \"leading\" | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapsible",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapsed",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onCollapsedChange",
        "type": "((collapsed: boolean) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "collapseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "expandLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "axis",
        "type": "DeformAxis | undefined",
        "optional": true,
        "description": "Deform axis; defaults to both. Bars that slide horizontally use `x`."
      },
      {
        "name": "touchAction",
        "type": "Property.TouchAction | undefined",
        "optional": true,
        "description": "Overrides the axis-derived touch action, e.g. `pan-y` for a horizontal bar."
      },
      {
        "name": "onGesture",
        "type": "((snapshot: GestureSnapshot) => void) | undefined",
        "optional": true,
        "description": "Receives each gesture snapshot so another surface can share this gesture."
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { Button, FloatingBar } from \"@ilovecode33/ui\";\n\nexport function FloatingBarExample() {\n  return (\n    <FloatingBar position=\"bottom\" label=\"Selection actions\">\n      <Button variant=\"secondary\" size=\"compact\">\n        Share\n      </Button>\n      <Button variant=\"primary\" size=\"compact\">\n        Done\n      </Button>\n    </FloatingBar>\n  );\n}"
  },
  {
    "name": "FormField",
    "kind": "component",
    "description": "Wraps a control with a label, hint and one or more error messages, injecting\n`id`, `aria-describedby` and `aria-invalid` into a cloned element or a render\ncallback. Active errors replace the hint and are announced via `role=\"alert\"`.\nAll text is passed in through props; no labels are built in.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label: string; hint?: string; error?: string | readonly string[]; id?: string; children: ReactNode | ((props: FieldControlProps) => ReactNode); }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "hint",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "error",
            "type": "string | readonly string[] | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "id",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode | ((props: FieldControlProps) => ReactNode)",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "hint",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "error",
        "type": "string | readonly string[] | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "id",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode | ((props: FieldControlProps) => ReactNode)",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { FormField, TextInput } from \"@ilovecode33/ui\";\n\nexport function FormFieldExample() {\n  return (\n    <FormField\n      label=\"Workspace name\"\n      hint=\"Up to 32 characters\"\n      error={[\"Must be at least 4 characters\", \"Use letters, numbers, or spaces only\"]}\n    >\n      <TextInput id=\"workspace-name\" name=\"workspaceName\" placeholder=\"Design team\" />\n    </FormField>\n  );\n}"
  },
  {
    "name": "GlassSurface",
    "kind": "component",
    "description": "Glass material surface forwarding native `div` attributes and merging caller\nstyles with deformation styles. With `deform` enabled, press handlers and a\nreduced-motion-aware glow are attached. Visible text comes only from\n`children`; no labels are built in.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "HTMLAttributes<HTMLDivElement> & { elevation?: \"default\" | \"raised\"; deform?: boolean; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "elevation",
            "type": "\"default\" | \"raised\" | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "elevation",
        "type": "\"default\" | \"raised\" | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { GlassSurface } from \"@ilovecode33/ui\";\n\nexport function GlassSurfaceExample() {\n  return (\n    <GlassSurface elevation=\"raised\">\n      <p>Translucent surface container</p>\n    </GlassSurface>\n  );\n}"
  },
  {
    "name": "List",
    "kind": "component",
    "description": "Accessible list that maps items to selectable/expandable rows using shared\nlist semantics. `selectedId` and `expandedIds` are controlled by the caller;\nselection and disclosure callbacks fire without internal state. Item text\ncomes from `items`; `label` is an optional caller-supplied prop.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ items: Array<ListItem<T>>; selectedId?: T; expandedIds?: readonly T[]; onSelect?: (id: T) => void; onToggleExpanded?: (id: T) => void; label?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "ListItem<T>[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "selectedId",
            "type": "T | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "expandedIds",
            "type": "readonly T[] | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onSelect",
            "type": "((id: T) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onToggleExpanded",
            "type": "((id: T) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "ListItem<T>[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "selectedId",
        "type": "T | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "expandedIds",
        "type": "readonly T[] | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onSelect",
        "type": "((id: T) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onToggleExpanded",
        "type": "((id: T) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { List } from \"@ilovecode33/ui\";\n\nconst items = [\n  { id: \"profile\", title: \"Profile\", subtitle: \"Name and avatar\" },\n  { id: \"notifications\", title: \"Notifications\", subtitle: \"Alerts and reminders\" },\n];\n\nexport function ListExample() {\n  const [selectedId, setSelectedId] = useState(\"profile\");\n\n  return (\n    <List items={items} selectedId={selectedId} onSelect={setSelectedId} label=\"Account settings\" />\n  );\n}"
  },
  {
    "name": "ListRow",
    "kind": "component",
    "description": "Single row inside a `List`: a button that reports selection and, when the\nitem has `expandedContent`, toggles a disclosure region linked by `useId`.\nSelection and expansion are fully controlled by props; one click fires both\ncallbacks. Text comes from the `item`; no labels are built in.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ item: ListItem<T>; selected?: boolean; expanded?: boolean; onSelect?: (id: T) => void; onToggleExpanded?: (id: T) => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "item",
            "type": "ListItem<T>",
            "optional": false,
            "description": ""
          },
          {
            "name": "selected",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "expanded",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onSelect",
            "type": "((id: T) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onToggleExpanded",
            "type": "((id: T) => void) | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "item",
        "type": "ListItem<T>",
        "optional": false,
        "description": ""
      },
      {
        "name": "selected",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "expanded",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onSelect",
        "type": "((id: T) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onToggleExpanded",
        "type": "((id: T) => void) | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { ListRow } from \"@ilovecode33/ui\";\n\nexport function ListRowExample() {\n  const [selected, setSelected] = useState(false);\n\n  return (\n    <ListRow\n      item={{ id: \"sync\", title: \"Cloud sync\", subtitle: \"Last synced just now\" }}\n      selected={selected}\n      onSelect={() => setSelected((prev) => !prev)}\n    />\n  );\n}"
  },
  {
    "name": "NavBar",
    "kind": "component",
    "description": "Top navigation header rendering a title, optional subtitle, optional trailing\nactions and a back button shown only when `onBack` is provided. `title` and\n`subtitle` are React nodes; the back button's accessible name comes from\n`backLabel`, which defaults to English.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ title: ReactNode; subtitle?: ReactNode; backLabel?: string; onBack?: () => void; actions?: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "title",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "subtitle",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          },
          {
            "name": "backLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onBack",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "title",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "subtitle",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      },
      {
        "name": "backLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onBack",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "actions",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Button, NavBar } from \"@ilovecode33/ui\";\n\nexport function NavBarExample() {\n  return (\n    <NavBar\n      title=\"Summer trip\"\n      subtitle=\"24 photos\"\n      backLabel=\"Albums\"\n      onBack={() => {}}\n      actions={\n        <Button variant=\"secondary\" size=\"compact\">\n          Share\n        </Button>\n      }\n    />\n  );\n}"
  },
  {
    "name": "NumberField",
    "kind": "component",
    "description": "Number input with a decrement button on the left and an increment button on\nthe right. The centre is a native `type=\"number\"` input (`inputMode=\"decimal\"`)\nthat receives every forwarded attribute (`value`, `min`, `max`, `step`,\n`onChange`, …); `className` styles the whole control. Buttons honour `min`,\n`max` and `step`, disable at the bounds, and fire the same `onChange` event as\ntyping. `decreaseLabel` / `increaseLabel` default to English.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "NumberFieldProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "decreaseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "increaseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "decreaseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "increaseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { FormField, NumberField } from \"@ilovecode33/ui\";\n\nexport function NumberFieldExample() {\n  return (\n    <FormField label=\"Quarterly target\">\n      <NumberField id=\"target\" name=\"target\" min={0} max={100} defaultValue={80} />\n    </FormField>\n  );\n}"
  },
  {
    "name": "PersonalizedAccentSheet",
    "kind": "component",
    "description": "Interactive modal sheet that guides the user step by step through four mood questions to craft\nand confirm a personalized accent palette, or choose between keeping or regenerating an existing one.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ open: boolean; existingConfig: CustomAccentConfig | null; resolvedTheme: \"light\" | \"dark\"; labels?: AccentBuilderLabels; onUseExisting: () => void; onConfirm: (config: CustomAccentConfig) => void; onClose: () => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "open",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "existingConfig",
            "type": "CustomAccentConfig | null",
            "optional": false,
            "description": ""
          },
          {
            "name": "resolvedTheme",
            "type": "\"light\" | \"dark\"",
            "optional": false,
            "description": ""
          },
          {
            "name": "labels",
            "type": "AccentBuilderLabels | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onUseExisting",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "onConfirm",
            "type": "(config: CustomAccentConfig) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "open",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "existingConfig",
        "type": "CustomAccentConfig | null",
        "optional": false,
        "description": ""
      },
      {
        "name": "resolvedTheme",
        "type": "\"light\" | \"dark\"",
        "optional": false,
        "description": ""
      },
      {
        "name": "labels",
        "type": "AccentBuilderLabels | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onUseExisting",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "onConfirm",
        "type": "(config: CustomAccentConfig) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Button, PersonalizedAccentSheet, useAccent, useTheme } from \"@ilovecode33/ui\";\n\nexport function PersonalizedAccentSheetExample() {\n  const [open, setOpen] = useState(false);\n  const { customAccent, setAccent, setCustomAccent } = useAccent();\n  const { resolved } = useTheme();\n\n  return (\n    <>\n      <Button variant=\"secondary\" onClick={() => setOpen(true)}>\n        Personalize accent\n      </Button>\n      <PersonalizedAccentSheet\n        open={open}\n        existingConfig={customAccent}\n        resolvedTheme={resolved}\n        onUseExisting={() => {\n          setAccent(\"custom\");\n          setOpen(false);\n        }}\n        onConfirm={(config) => {\n          setCustomAccent(config);\n          setOpen(false);\n        }}\n        onClose={() => setOpen(false)}\n      />\n    </>\n  );\n}"
  },
  {
    "name": "PhotoGrid",
    "kind": "component",
    "description": "Grid of photo buttons rendered from `items`. In selection mode the buttons\nexpose `aria-pressed` and call `onToggle`; otherwise they call `onOpen` with\nthe item's index. `label` and the per-button accessible names use English\ndefaults built from `item.alt`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ items: PhotoItem[]; selectedIds?: readonly string[]; selectionMode?: boolean; onToggle?: (id: string) => void; onOpen?: (index: number) => void; label?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "PhotoItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "selectedIds",
            "type": "readonly string[] | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "selectionMode",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onToggle",
            "type": "((id: string) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onOpen",
            "type": "((index: number) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "PhotoItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "selectedIds",
        "type": "readonly string[] | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "selectionMode",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onToggle",
        "type": "((id: string) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onOpen",
        "type": "((index: number) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { PhotoGrid, useSelectionMode } from \"@ilovecode33/ui\";\n\nconst photos = [\n  { id: \"1\", alt: \"Coastline\", emoji: \"🌊\" },\n  { id: \"2\", alt: \"Mountains\", emoji: \"⛰️\" },\n  { id: \"3\", alt: \"Forest trail\", emoji: \"🌲\" },\n];\n\nexport function PhotoGridExample() {\n  const selection = useSelectionMode();\n\n  return (\n    <PhotoGrid\n      items={photos}\n      selectionMode={selection.active}\n      selectedIds={selection.selectedIds}\n      onToggle={selection.toggle}\n      label=\"Trip photos\"\n    />\n  );\n}"
  },
  {
    "name": "PhotoViewer",
    "kind": "component",
    "description": "Fullscreen dialog showing one photo with previous/next controls, a scrim and\nswipe/arrow-key navigation. `index` is controlled; steps are clamped by the\nshared media reducer. Escape or a downward swipe closes via `onClose`.\n`title` and the three button `labels` have English defaults.",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "options",
        "type": "{ items: PhotoItem[]; index: number; onIndexChange: (index: number) => void; onClose: () => void; title?: string; labels?: { close?: string; previous?: string; next?: string; }; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "PhotoItem[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "index",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "onIndexChange",
            "type": "(index: number) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "title",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "labels",
            "type": "{ close?: string; previous?: string; next?: string; } | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "PhotoItem[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "index",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "onIndexChange",
        "type": "(index: number) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "title",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "labels",
        "type": "{ close?: string; previous?: string; next?: string; } | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Button, PhotoViewer } from \"@ilovecode33/ui\";\n\nconst photos = [\n  { id: \"1\", alt: \"Coastline\", emoji: \"🌊\" },\n  { id: \"2\", alt: \"Mountains\", emoji: \"⛰️\" },\n];\n\nexport function PhotoViewerExample() {\n  const [index, setIndex] = useState<number | null>(null);\n\n  return (\n    <>\n      <Button variant=\"secondary\" onClick={() => setIndex(0)}>\n        Open viewer\n      </Button>\n      {index !== null && (\n        <PhotoViewer\n          items={photos}\n          index={index}\n          onIndexChange={setIndex}\n          onClose={() => setIndex(null)}\n          title=\"Trip album\"\n        />\n      )}\n    </>\n  );\n}"
  },
  {
    "name": "Popover",
    "kind": "component",
    "description": "Small anchored dialog rendered only while `open`. A document-level pointer\nlistener closes it on outside presses and Escape also calls `onClose`; both\nlisteners are attached only while open. Visibility is fully controlled by\nthe caller, and `label` supplies its accessible name.",
    "returnType": "JSX.Element | null",
    "parameters": [
      {
        "name": "options",
        "type": "{ open: boolean; onClose: () => void; label: string; children: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "open",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "open",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Button, Popover } from \"@ilovecode33/ui\";\n\nexport function PopoverExample() {\n  const [open, setOpen] = useState(false);\n\n  return (\n    <div>\n      <Button variant=\"secondary\" onClick={() => setOpen((prev) => !prev)}>\n        Filter options\n      </Button>\n      <Popover open={open} onClose={() => setOpen(false)} label=\"Filter options\">\n        <p>Show recent updates only</p>\n      </Popover>\n    </div>\n  );\n}"
  },
  {
    "name": "PressGlow",
    "kind": "component",
    "description": "Decorative bloom layer for an element using `useDeform().style`. `pulse`\nremounts the layer per press; `held` keeps it visible until release. It is\naria-hidden, never focusable, and returns null when `pulse` is zero.",
    "returnType": "JSX.Element | null",
    "parameters": [
      {
        "name": "options",
        "type": "{ pulse: number; held?: boolean; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "pulse",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "held",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "pulse",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "held",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { PressGlow, useDeform } from \"@ilovecode33/ui\";\n\nexport function PressGlowExample() {\n  const { handlers, style, state, pulse } = useDeform();\n\n  return (\n    <div {...handlers} style={style}>\n      <PressGlow pulse={pulse} held={state.active} />\n      <span>Press to highlight</span>\n    </div>\n  );\n}"
  },
  {
    "name": "ProgressBar",
    "kind": "component",
    "description": "Determinate progress bar exposing ARIA value semantics and a visible\npercentage. `value` is clamped to 0–`max` for the fill width while the raw\n`value` is reported to assistive tech; `max <= 0` renders an empty bar.\n`label` is a prop with an English default.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ value: number; max?: number; label?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "max",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "max",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { ProgressBar } from \"@ilovecode33/ui\";\n\nexport function ProgressBarExample() {\n  return <ProgressBar value={68} max={100} label=\"Upload progress\" />;\n}"
  },
  {
    "name": "RadioGroup",
    "kind": "component",
    "description": "Controlled radio group: `value` and `onChange` come from the caller, with\nonly the checked option in the tab order. Arrow Up/Down wrap through the\noptions and call `onChange`. Option labels, including the group `label`, are\ncaller-supplied; no English defaults are built in.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ options: Array<RadioOption<T>>; value: T; onChange: (value: T) => void; label: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "options",
            "type": "RadioOption<T>[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "T",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(value: T) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "options",
        "type": "RadioOption<T>[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "T",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(value: T) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { RadioGroup } from \"@ilovecode33/ui\";\n\nexport function RadioGroupExample() {\n  const [visibility, setVisibility] = useState<\"private\" | \"shared\">(\"private\");\n\n  return (\n    <RadioGroup\n      label=\"Visibility\"\n      value={visibility}\n      onChange={setVisibility}\n      options={[\n        { value: \"private\", label: \"Private\" },\n        { value: \"shared\", label: \"Shared link\" },\n      ]}\n    />\n  );\n}"
  },
  {
    "name": "Row",
    "kind": "component",
    "description": "Minimal horizontal layout container forwarding native `div` attributes and a\ncaller-supplied class name. It renders `children` unchanged and provides no\ntext or labels of its own.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "props",
        "type": "HTMLAttributes<HTMLDivElement>",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "nativeElement": "html",
    "example": "import { Button, Row } from \"@ilovecode33/ui\";\n\nexport function RowExample() {\n  return (\n    <Row>\n      <Button variant=\"secondary\">Reset</Button>\n      <Button variant=\"primary\">Apply</Button>\n    </Row>\n  );\n}"
  },
  {
    "name": "SearchBar",
    "kind": "component",
    "description": "Controlled search input with a leading icon and a clear button that appears\nonly when `value` is non-empty. Clearing calls `onChange('')` then `onClear`.\n`placeholder`, `label` and `clearLabel` are props with English defaults.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ value: string; onChange: (value: string) => void; placeholder?: string; label?: string; clearLabel?: string; onClear?: () => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(value: string) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "placeholder",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "clearLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onClear",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(value: string) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "placeholder",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "clearLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onClear",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { SearchBar } from \"@ilovecode33/ui\";\n\nexport function SearchBarExample() {\n  const [query, setQuery] = useState(\"\");\n\n  return <SearchBar value={query} onChange={setQuery} placeholder=\"Search albums\" />;\n}"
  },
  {
    "name": "Segmented",
    "kind": "component",
    "description": "iOS-style segmented control rendering a measured pill over option buttons.\nControlled through `value`/`onChange`; slot geometry is measured in a layout\neffect so the pill mounts at its final size and snaps on drag release.\nOnly the selected pill is draggable; arrow/Home/End keys change selection.\nOption labels and the optional `label` are supplied by props.\n\nThe drag engine lives in `useSegmentPillDrag`: the outer pill is a static\nseat that only owns the slot `left`/`width`, while a persistent inner layer\nowns the whole visible pill. `translate` carries the damped follow and\nuseDeform's `transform` supplies scale/elastic feedback on that same layer, so\nthe two compose instead of cancelling. Releases are re-based against the new\nseat so a drag that ends on the last slot never jumps or rebounds.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; label?: string; deform?: boolean; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "options",
            "type": "SegmentOption<T>[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "T",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(v: T) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "options",
        "type": "SegmentOption<T>[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "T",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(v: T) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Segmented } from \"@ilovecode33/ui\";\n\nexport function SegmentedExample() {\n  const [view, setView] = useState<\"grid\" | \"list\">(\"grid\");\n\n  return (\n    <Segmented\n      label=\"Layout\"\n      value={view}\n      onChange={setView}\n      options={[\n        { value: \"grid\", label: \"Grid\" },\n        { value: \"list\", label: \"List\" },\n      ]}\n    />\n  );\n}"
  },
  {
    "name": "Select",
    "kind": "component",
    "description": "Custom listbox-style dropdown supporting rich option content (leading nodes,\nicons) with full keyboard and ARIA combobox behavior.\nControlled via `value` or uncontrolled via `defaultValue`; closes on outside\npointerdown or Escape (focus returns to the trigger on select and Escape).\nA vertical-dominant trigger drag opens the menu toward the drag; a\nhorizontal-dominant drag is ignored; a plain click toggles. On touch the drag\narms only after a long press, so swiping the page over the trigger scrolls\ninstead of opening the menu.\n`placeholder` defaults to 'Select...'; labels come from props or children.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "SelectProps<T>",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "options",
            "type": "SelectOption<T>[] | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "value",
            "type": "T | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "defaultValue",
            "type": "T | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "((event: SelectChangeEvent<T>) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "placeholder",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": "Alias for aria-label"
          },
          {
            "name": "aria-label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "disabled",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "id",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "name",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Elastic drag feedback. Defaults to true."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": true,
            "description": "Backward compatibility: <option> children"
          }
        ]
      }
    ],
    "props": [
      {
        "name": "options",
        "type": "SelectOption<T>[] | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "value",
        "type": "T | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "defaultValue",
        "type": "T | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "((event: SelectChangeEvent<T>) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "placeholder",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": "Alias for aria-label"
      },
      {
        "name": "aria-label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "disabled",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "id",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "name",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Elastic drag feedback. Defaults to true."
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": true,
        "description": "Backward compatibility: <option> children"
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Select } from \"@ilovecode33/ui\";\n\nexport function SelectExample() {\n  const [quarter, setQuarter] = useState(\"q2\");\n\n  return (\n    <Select\n      label=\"Quarter\"\n      value={quarter}\n      onChange={(event) => setQuarter(event.target.value)}\n      options={[\n        { value: \"q1\", label: \"Q1\" },\n        { value: \"q2\", label: \"Q2\" },\n        { value: \"q3\", label: \"Q3\" },\n      ]}\n    />\n  );\n}"
  },
  {
    "name": "Sheet",
    "kind": "component",
    "description": "Modal sheet rendering a scrim, panel, title, close button, and children.\nControlled by `open`; the scrim, close button, and Escape call `onClose`.\nFocus moves to the close button on open and is restored on close.\n`title` and `closeLabel` come from props; the close label defaults to English.",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "options",
        "type": "{ open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; style?: CSSProperties; closeLabel?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "open",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onClose",
            "type": "() => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "title",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "style",
            "type": "CSSProperties | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "closeLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "open",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onClose",
        "type": "() => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "title",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "style",
        "type": "CSSProperties | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "closeLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Button, Sheet } from \"@ilovecode33/ui\";\n\nexport function SheetExample() {\n  const [open, setOpen] = useState(false);\n\n  return (\n    <>\n      <Button variant=\"secondary\" onClick={() => setOpen(true)}>\n        Edit details\n      </Button>\n      <Sheet open={open} onClose={() => setOpen(false)} title=\"Album details\">\n        <p>Rename the album or update its sharing settings.</p>\n      </Sheet>\n    </>\n  );\n}"
  },
  {
    "name": "Skeleton",
    "kind": "component",
    "description": "Decorative shimmer placeholder for loading states, hidden from assistive\ntechnology. `width` and `height` default to 100% and 16px.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ width?: string; height?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "width",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "height",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "width",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "height",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Skeleton, Stack } from \"@ilovecode33/ui\";\n\nexport function SkeletonExample() {\n  return (\n    <Stack gap=\"sm\">\n      <Skeleton width=\"60%\" height=\"1.25rem\" />\n      <Skeleton width=\"100%\" height=\"3rem\" />\n    </Stack>\n  );\n}"
  },
  {
    "name": "SliderRow",
    "kind": "component",
    "description": "Labelled native range input with a live formatted value output.\nFully controlled through `value`/`onChange`; `label` and `fmt` are supplied\nby props (there is no default label).",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label: string; min: number; max: number; step: number; value: number; fmt: (v: number) => string; onChange: (v: number) => void; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "min",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "max",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "step",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "fmt",
            "type": "(v: number) => string",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(v: number) => void",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "min",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "max",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "step",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "fmt",
        "type": "(v: number) => string",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(v: number) => void",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { SliderRow } from \"@ilovecode33/ui\";\n\nexport function SliderRowExample() {\n  const [volume, setVolume] = useState(60);\n\n  return (\n    <SliderRow\n      label=\"Volume\"\n      min={0}\n      max={100}\n      step={5}\n      value={volume}\n      fmt={(value) => `${value}%`}\n      onChange={setVolume}\n    />\n  );\n}"
  },
  {
    "name": "Stack",
    "kind": "component",
    "description": "Vertical layout container that maps `gap` to a data attribute for styling\nand forwards all other div attributes. Defaults to the `md` gap.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "HTMLAttributes<HTMLDivElement> & { gap?: \"sm\" | \"md\" | \"lg\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "gap",
            "type": "\"sm\" | \"md\" | \"lg\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "gap",
        "type": "\"sm\" | \"md\" | \"lg\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Badge, Stack } from \"@ilovecode33/ui\";\n\nexport function StackExample() {\n  return (\n    <Stack gap=\"md\">\n      <Badge tone=\"neutral\">Draft</Badge>\n      <Badge tone=\"success\">Published</Badge>\n    </Stack>\n  );\n}"
  },
  {
    "name": "Stat",
    "kind": "component",
    "description": "Compact stat displaying a value above its label, with an optional tone\nclass. `label` and `value` come from props.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label: string; value: ReactNode; tone?: \"accent\" | \"success\" | \"danger\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "tone",
            "type": "\"accent\" | \"success\" | \"danger\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "tone",
        "type": "\"accent\" | \"success\" | \"danger\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Stat } from \"@ilovecode33/ui\";\n\nexport function StatExample() {\n  return <Stat label=\"Completion\" value=\"84%\" tone=\"success\" />;\n}"
  },
  {
    "name": "StatusStat",
    "kind": "component",
    "description": "Status stat pairing a value and label with a status icon and color.\nSuccess/danger colors stay fixed rather than following the theme accent.\n`label` and `value` are supplied by props; the icon is decorative.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ label: string; value: ReactNode; status: \"success\" | \"danger\" | \"neutral\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "status",
            "type": "\"neutral\" | \"success\" | \"danger\"",
            "optional": false,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "status",
        "type": "\"neutral\" | \"success\" | \"danger\"",
        "optional": false,
        "description": ""
      }
    ],
    "example": "import { StatusStat } from \"@ilovecode33/ui\";\n\nexport function StatusStatExample() {\n  return <StatusStat label=\"Build status\" value=\"Passing\" status=\"success\" />;\n}"
  },
  {
    "name": "Stepper",
    "kind": "component",
    "description": "Numeric stepper with decrement/increment buttons and a tappable value that\nturns into a number input for direct entry. Controlled via `value`/`onChange`;\nsteps are clamped to `min`/`max` (0-99 by default) and buttons disable at the\nbounds. Enter or blur commits, Escape cancels. `label`, `decreaseLabel` and\n`increaseLabel` are supplied by props and default to English.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; label: string; decreaseLabel?: string; increaseLabel?: string; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "value",
            "type": "number",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(value: number) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "min",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "max",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "step",
            "type": "number | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "decreaseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "increaseLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "value",
        "type": "number",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(value: number) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "min",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "max",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "step",
        "type": "number | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "decreaseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "increaseLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Stepper } from \"@ilovecode33/ui\";\n\nexport function StepperExample() {\n  const [guests, setGuests] = useState(2);\n\n  return <Stepper label=\"Guests\" value={guests} onChange={setGuests} min={1} max={10} />;\n}"
  },
  {
    "name": "Switch",
    "kind": "component",
    "description": "Toggle switch with `aria-checked` synced to the controlled `checked` prop.\nClicking calls `onChange` with the toggled value. A touch drag arms only\nafter a long press, so swiping the page never flips the switch; dragging the\nknob then follows the pointer (with `Deformable` supplying stretch/squash\nfeedback) and commits the side it ends on. Mouse drags stay immediate.\nPress phases and click suppression come from the shared gesture machine.\n`label` is supplied by props and used as the accessible name.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ checked: boolean; onChange: (v: boolean) => void; label: string; deform?: boolean; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "checked",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(v: boolean) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "checked",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(v: boolean) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "deform",
        "type": "boolean | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Switch } from \"@ilovecode33/ui\";\n\nexport function SwitchExample() {\n  const [enabled, setEnabled] = useState(true);\n\n  return <Switch checked={enabled} onChange={setEnabled} label=\"Automatic backups\" />;\n}"
  },
  {
    "name": "TabBar",
    "kind": "component",
    "description": "iOS-style navigation tab bar rendering a tab per item in a nav landmark.\nControlled via `value`/`onChange`; arrow/Home/End keys move selection.\n`label` defaults to 'Sections'; item labels, icons, and badges come from props.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ items: Array<TabItem<T>>; value: T; onChange: (value: T) => void; label?: string; variant?: \"inline\" | \"fixed\"; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "items",
            "type": "TabItem<T>[]",
            "optional": false,
            "description": ""
          },
          {
            "name": "value",
            "type": "T",
            "optional": false,
            "description": ""
          },
          {
            "name": "onChange",
            "type": "(value: T) => void",
            "optional": false,
            "description": ""
          },
          {
            "name": "label",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "variant",
            "type": "\"inline\" | \"fixed\" | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "items",
        "type": "TabItem<T>[]",
        "optional": false,
        "description": ""
      },
      {
        "name": "value",
        "type": "T",
        "optional": false,
        "description": ""
      },
      {
        "name": "onChange",
        "type": "(value: T) => void",
        "optional": false,
        "description": ""
      },
      {
        "name": "label",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "variant",
        "type": "\"inline\" | \"fixed\" | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { useState } from \"react\";\nimport { TabBar } from \"@ilovecode33/ui\";\n\nexport function TabBarExample() {\n  const [tab, setTab] = useState<\"overview\" | \"activity\" | \"files\">(\"overview\");\n\n  return (\n    <TabBar\n      label=\"Project sections\"\n      variant=\"inline\"\n      value={tab}\n      onChange={setTab}\n      items={[\n        { value: \"overview\", label: \"Overview\" },\n        { value: \"activity\", label: \"Activity\" },\n        { value: \"files\", label: \"Files\" },\n      ]}\n    />\n  );\n}"
  },
  {
    "name": "TextArea",
    "kind": "component",
    "description": "Native multi-line text input with field-state styling. Forwards all textarea\nattributes; labels and placeholder come from the caller.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "props",
        "type": "TextareaHTMLAttributes<HTMLTextAreaElement>",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "nativeElement": "textarea",
    "example": "import { FormField, TextArea } from \"@ilovecode33/ui\";\n\nexport function TextAreaExample() {\n  return (\n    <FormField label=\"Notes\" hint=\"Optional description\">\n      <TextArea id=\"notes\" name=\"notes\" rows={4} placeholder=\"Add notes\" />\n    </FormField>\n  );\n}"
  },
  {
    "name": "TextInput",
    "kind": "component",
    "description": "Native single-line text input with field-state styling. Forwards all input\nattributes; labels and placeholder come from the caller.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "props",
        "type": "InputHTMLAttributes<HTMLInputElement>",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "nativeElement": "input",
    "example": "import { FormField, TextInput } from \"@ilovecode33/ui\";\n\nexport function TextInputExample() {\n  return (\n    <FormField label=\"Album name\" hint=\"Up to 20 characters\">\n      <TextInput id=\"album-name\" name=\"albumName\" placeholder=\"Album name\" />\n    </FormField>\n  );\n}"
  },
  {
    "name": "ThemeProvider",
    "kind": "component",
    "description": "Provides theme and global corner-radius context, applying the saved/default\ntheme (`data-theme`) and radius tier (`data-radius`: `sharp`, `default`, or\n`rounded`) in a layout effect before paint. Follows OS changes for `system`,\nand persists preferences to localStorage.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ children: ReactNode; defaultTheme?: Theme; defaultRadius?: RadiusPreset; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "defaultTheme",
            "type": "Theme | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "defaultRadius",
            "type": "\"default\" | \"sharp\" | \"rounded\" | undefined",
            "optional": true,
            "description": "Global corner-radius tier: `sharp` (0px), `default`, or `rounded` (larger)."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "defaultTheme",
        "type": "Theme | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "defaultRadius",
        "type": "\"default\" | \"sharp\" | \"rounded\" | undefined",
        "optional": true,
        "description": "Global corner-radius tier: `sharp` (0px), `default`, or `rounded` (larger)."
      }
    ],
    "example": "import { Button, ThemeProvider, ThemeSwitcher } from \"@ilovecode33/ui\";\n\nexport function ThemeProviderExample() {\n  return (\n    <ThemeProvider defaultTheme=\"system\" defaultRadius=\"rounded\">\n      <ThemeSwitcher />\n      <Button variant=\"primary\">Save changes</Button>\n    </ThemeProvider>\n  );\n}"
  },
  {
    "name": "ThemeSwitcher",
    "kind": "component",
    "description": "Three-option appearance picker (system / light / dark) with `aria-pressed`\nsynced to the current theme. A sliding pill reuses the same drag engine as\n`Segmented` (`useSegmentPillDrag`), so the appearance control feels identical:\nheavy breakaway, damped follow, and a re-based settle with no boundary\nrebound. Labels default to English and can be passed via `labels`.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ labels?: ThemeSwitcherLabels; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "labels",
            "type": "ThemeSwitcherLabels | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "labels",
        "type": "ThemeSwitcherLabels | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { ThemeSwitcher } from \"@ilovecode33/ui\";\n\nexport function ThemeSwitcherExample() {\n  return <ThemeSwitcher />;\n}"
  },
  {
    "name": "Thumbnail",
    "kind": "component",
    "description": "Small square thumbnail rendering a lazy-loaded image, or an emoji fallback\nthat is hidden from assistive technology. `alt` defaults to an empty string.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "{ src?: string; alt?: string; emoji?: ReactNode; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "src",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "alt",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "emoji",
            "type": "ReactNode",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "src",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "alt",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "emoji",
        "type": "ReactNode",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Thumbnail } from \"@ilovecode33/ui\";\n\nexport function ThumbnailExample() {\n  return <Thumbnail emoji=\"⛰️\" alt=\"Mountain album cover\" />;\n}"
  },
  {
    "name": "Toast",
    "kind": "component",
    "description": "Conditionally rendered transient message with tone styling and optional\naction/dismiss buttons. `visible` drives the transition: true animates the\ntoast in, false plays the leave animation and only then unmounts (instantly\nunder `prefers-reduced-motion`) and calls `onExited`, so a host can swap in\nthe next message without the two overlapping. Danger messages are announced\nassertively. `message`, `actionLabel`, and `dismissLabel` (default 'Dismiss')\ncome from props. Positioned at the top on mobile and top-right on desktop;\nhosts with a fixed top header can set `--toast-offset` on `:root` or\n`document.body` to shift it clear. Portals to `document.body` so ancestor\n`backdrop-filter` or `transform` never traps its fixed positioning.\nAutomatically calls `onDismiss` after `duration` ms (default 3000ms); pass\n`duration={0}` when an external controller such as `useToast` owns the timer.",
    "returnType": "ReactNode",
    "parameters": [
      {
        "name": "options",
        "type": "{ tone?: FeedbackTone; message: string; visible: boolean; actionLabel?: string; onAction?: () => void; onDismiss?: () => void; onExited?: () => void; dismissLabel?: string; duration?: number; }",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "tone",
            "type": "FeedbackTone | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "message",
            "type": "string",
            "optional": false,
            "description": ""
          },
          {
            "name": "visible",
            "type": "boolean",
            "optional": false,
            "description": ""
          },
          {
            "name": "actionLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onAction",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onDismiss",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onExited",
            "type": "(() => void) | undefined",
            "optional": true,
            "description": "Called once the leave animation finished and the toast unmounted."
          },
          {
            "name": "dismissLabel",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "duration",
            "type": "number | undefined",
            "optional": true,
            "description": "Auto-dismiss delay in milliseconds when `onDismiss` is provided; `0` disables it."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "tone",
        "type": "FeedbackTone | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "message",
        "type": "string",
        "optional": false,
        "description": ""
      },
      {
        "name": "visible",
        "type": "boolean",
        "optional": false,
        "description": ""
      },
      {
        "name": "actionLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onAction",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onDismiss",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onExited",
        "type": "(() => void) | undefined",
        "optional": true,
        "description": "Called once the leave animation finished and the toast unmounted."
      },
      {
        "name": "dismissLabel",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "duration",
        "type": "number | undefined",
        "optional": true,
        "description": "Auto-dismiss delay in milliseconds when `onDismiss` is provided; `0` disables it."
      }
    ],
    "example": "import { useState } from \"react\";\nimport { Button, Toast } from \"@ilovecode33/ui\";\n\nexport function ToastExample() {\n  const [visible, setVisible] = useState(false);\n\n  return (\n    <>\n      <Button variant=\"secondary\" onClick={() => setVisible(true)}>\n        Show toast\n      </Button>\n      <Toast\n        tone=\"success\"\n        message=\"Draft saved\"\n        visible={visible}\n        onDismiss={() => setVisible(false)}\n      />\n    </>\n  );\n}"
  },
  {
    "name": "UIFoundation",
    "kind": "component",
    "description": "Single entry point composing theme, accent, and locale context providers,\nwith `defaultTheme`/`defaultAccent` overrides.\nLocale is controlled via `locale` or uncontrolled via `defaultLocale`\n(default 'en'); dictionaries come from the host and `t` falls back to the key.\nWrapped content disables text selection; form fields keep it.",
    "returnType": "JSX.Element",
    "parameters": [
      {
        "name": "options",
        "type": "UIFoundationProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "children",
            "type": "ReactNode",
            "optional": false,
            "description": ""
          },
          {
            "name": "defaultTheme",
            "type": "Theme | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "defaultAccent",
            "type": "\"warmth\" | \"serenity\" | \"growth\" | \"gentle\" | \"vitality\" | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "defaultRadius",
            "type": "\"default\" | \"sharp\" | \"rounded\" | undefined",
            "optional": true,
            "description": "Global corner-radius preset (`sharp`, `default`, or `rounded`)."
          },
          {
            "name": "locale",
            "type": "string | undefined",
            "optional": true,
            "description": "Controlled locale."
          },
          {
            "name": "defaultLocale",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "onLocaleChange",
            "type": "((locale: string) => void) | undefined",
            "optional": true,
            "description": ""
          },
          {
            "name": "dictionary",
            "type": "Record<string, string> | undefined",
            "optional": true,
            "description": "Active message map."
          },
          {
            "name": "dictionaries",
            "type": "Record<string, Record<string, string>> | undefined",
            "optional": true,
            "description": "All locales keyed by locale name; resolved from `locale`."
          },
          {
            "name": "localeStorageKey",
            "type": "string | undefined",
            "optional": true,
            "description": "localStorage key for the locale. Empty string disables persistence."
          },
          {
            "name": "className",
            "type": "string | undefined",
            "optional": true,
            "description": ""
          }
        ]
      }
    ],
    "props": [
      {
        "name": "children",
        "type": "ReactNode",
        "optional": false,
        "description": ""
      },
      {
        "name": "defaultTheme",
        "type": "Theme | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "defaultAccent",
        "type": "\"warmth\" | \"serenity\" | \"growth\" | \"gentle\" | \"vitality\" | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "defaultRadius",
        "type": "\"default\" | \"sharp\" | \"rounded\" | undefined",
        "optional": true,
        "description": "Global corner-radius preset (`sharp`, `default`, or `rounded`)."
      },
      {
        "name": "locale",
        "type": "string | undefined",
        "optional": true,
        "description": "Controlled locale."
      },
      {
        "name": "defaultLocale",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "onLocaleChange",
        "type": "((locale: string) => void) | undefined",
        "optional": true,
        "description": ""
      },
      {
        "name": "dictionary",
        "type": "Record<string, string> | undefined",
        "optional": true,
        "description": "Active message map."
      },
      {
        "name": "dictionaries",
        "type": "Record<string, Record<string, string>> | undefined",
        "optional": true,
        "description": "All locales keyed by locale name; resolved from `locale`."
      },
      {
        "name": "localeStorageKey",
        "type": "string | undefined",
        "optional": true,
        "description": "localStorage key for the locale. Empty string disables persistence."
      },
      {
        "name": "className",
        "type": "string | undefined",
        "optional": true,
        "description": ""
      }
    ],
    "example": "import { Button, UIFoundation } from \"@ilovecode33/ui\";\n\nexport function UIFoundationExample() {\n  return (\n    <UIFoundation defaultTheme=\"system\" defaultAccent=\"warmth\">\n      <Button variant=\"primary\">Save changes</Button>\n    </UIFoundation>\n  );\n}"
  },
  {
    "name": "Watermark",
    "kind": "component",
    "description": "Non-interactive diagonal repeating text watermark overlay with an optional corner badge.\nDefaults to filling its nearest positioned parent; pass `fixed` to span the full viewport.\nAlways marked `aria-hidden=\"true\"` and `pointer-events: none` so underlying controls stay usable.",
    "returnType": "JSX.Element | null",
    "parameters": [
      {
        "name": "options",
        "type": "WatermarkProps",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "text",
            "type": "string",
            "optional": false,
            "description": "Text repeated diagonally across the watermark surface."
          },
          {
            "name": "rows",
            "type": "number | undefined",
            "optional": true,
            "description": "Number of diagonal rows rendered across the overlay (defaults to `3`)."
          },
          {
            "name": "fixed",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Pin the watermark across the viewport (`fixed`) instead of the nearest positioned parent."
          },
          {
            "name": "badge",
            "type": "ReactNode",
            "optional": true,
            "description": "Optional compact status pill displayed in the top-right corner of the overlay."
          }
        ]
      }
    ],
    "props": [
      {
        "name": "text",
        "type": "string",
        "optional": false,
        "description": "Text repeated diagonally across the watermark surface."
      },
      {
        "name": "rows",
        "type": "number | undefined",
        "optional": true,
        "description": "Number of diagonal rows rendered across the overlay (defaults to `3`)."
      },
      {
        "name": "fixed",
        "type": "boolean | undefined",
        "optional": true,
        "description": "Pin the watermark across the viewport (`fixed`) instead of the nearest positioned parent."
      },
      {
        "name": "badge",
        "type": "ReactNode",
        "optional": true,
        "description": "Optional compact status pill displayed in the top-right corner of the overlay."
      }
    ],
    "example": "import { Watermark } from \"@ilovecode33/ui\";\n\nexport function WatermarkExample() {\n  return <Watermark text=\"PREVIEW · DRAFT\" fixed={false} badge=\"Preview build\" />;\n}"
  },
  {
    "name": "useAccent",
    "kind": "hook",
    "description": "Return the accent context (`accent`, `setAccent`, `customAccent`, and `setCustomAccent`)\nsupplied by `<AccentProvider>`. Throws when called outside that provider so consumers\nalways receive a non-null value.",
    "returnType": "AccentValue",
    "parameters": [],
    "props": [],
    "example": "import { Button, useAccent } from \"@ilovecode33/ui\";\n\nexport function UseAccentExample() {\n  const { accent, setAccent } = useAccent();\n\n  return (\n    <Button variant=\"secondary\" onClick={() => setAccent(\"serenity\")}>\n      Accent: {accent}\n    </Button>\n  );\n}"
  },
  {
    "name": "useDeform",
    "kind": "hook",
    "description": "Pointer-drag feedback returning handlers, transform/glow style, state, and press pulse.",
    "returnType": "DeformResult",
    "parameters": [
      {
        "name": "options",
        "type": "DeformOptions",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "max",
            "type": "number | undefined",
            "optional": true,
            "description": "Resistance limit in px. Farther drags approach it asymptotically."
          },
          {
            "name": "axis",
            "type": "DeformAxis | undefined",
            "optional": true,
            "description": "Which axis responds to the drag."
          },
          {
            "name": "enabled",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Set false to disable gesture feedback."
          },
          {
            "name": "touchAction",
            "type": "Property.TouchAction | undefined",
            "optional": true,
            "description": "Override `touch-action`; by axis: x → pan-y, y → pan-x, both → none."
          },
          {
            "name": "longPressMs",
            "type": "number | undefined",
            "optional": true,
            "description": "Touch press (ms) that arms drag feedback. Until it elapses, movement\nscrolls the page and never deforms the control. Mouse input is immediate."
          },
          {
            "name": "onGesture",
            "type": "((snapshot: GestureSnapshot) => void) | undefined",
            "optional": true,
            "description": "Observes the press and drag phases, e.g. to open a list on a vertical drag."
          }
        ]
      }
    ],
    "props": [],
    "example": "import { PressGlow, useDeform } from \"@ilovecode33/ui\";\n\nexport function UseDeformExample() {\n  const { handlers, style, state, pulse } = useDeform({ axis: \"both\", max: 12 });\n\n  return (\n    <div {...handlers} style={style}>\n      <PressGlow pulse={pulse} held={state.active} />\n      <span>Drag to bend</span>\n    </div>\n  );\n}"
  },
  {
    "name": "useLocale",
    "kind": "hook",
    "description": "Return the locale context from `<UIFoundation>`: the active `locale`, `setLocale`,\nthe `t` translator, and the current `dictionary`. Throws outside the provider.",
    "returnType": "LocaleValue",
    "parameters": [],
    "props": [],
    "example": "import { useLocale } from \"@ilovecode33/ui\";\n\nexport function UseLocaleExample() {\n  const { locale, t } = useLocale();\n\n  return <h1 lang={locale}>{t(\"settings.title\")}</h1>;\n}"
  },
  {
    "name": "usePrefersReducedMotion",
    "kind": "hook",
    "description": "Track the `prefers-reduced-motion: reduce` media query. Initializes from the\ncurrent match (false on the server) and subscribes to changes for the lifetime\nof the component. Returns true while the user requests reduced motion.",
    "returnType": "boolean",
    "parameters": [],
    "props": [],
    "example": "import { usePrefersReducedMotion } from \"@ilovecode33/ui\";\n\nexport function UsePrefersReducedMotionExample() {\n  const reducedMotion = usePrefersReducedMotion();\n\n  return <p>{reducedMotion ? \"Reduced motion enabled\" : \"Standard motion\"}</p>;\n}"
  },
  {
    "name": "useSegmentPillDrag",
    "kind": "hook",
    "description": "Shared pointer-drag engine for a sliding pill over equal- or mixed-width options.",
    "returnType": "{ trackRef: RefObject<HTMLDivElement | null>; thumbRef: RefObject<HTMLDivElement | null>; shiftRef: RefObject<HTMLDivElement | null>; slots: { left: number; width: number; top?: number | undefined; height?: number | undefined; }[] | null; geometry: { left: number; width: number; top?: number | undefined; height?: number | undefined; }; activeIndex: number; highlightedIndex: number; dragging: boolean; settling: boolean; hoveredIndex: number | null; setHoveredIndex: Dispatch<SetStateAction<number | null>>; glow: { x: number; y: number; held: boolean; }; handlers: { onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void; onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void; onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void; onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void; }; thumbStyle: CSSProperties; shiftStyle: CSSProperties; pulse: number; gesture: { start: (clientX: number, clientY: number, index?: number) => void; move: (clientX: number, clientY: number) => void; end: (clientX: number, clientY: number, { cancelled, pointerType }: { cancelled: boolean; pointerType: string; }) => void; }; }",
    "parameters": [
      {
        "name": "options",
        "type": "UseSegmentPillDragOptions<T>",
        "optional": false,
        "description": "",
        "options": [
          {
            "name": "values",
            "type": "readonly T[]",
            "optional": false,
            "description": "Option values in render order. Keep this reference or at least its length stable."
          },
          {
            "name": "value",
            "type": "T",
            "optional": false,
            "description": "Currently selected value; drives the settled seat."
          },
          {
            "name": "layoutKey",
            "type": "unknown",
            "optional": true,
            "description": "Re-measures slot geometry when the track switches between layouts."
          },
          {
            "name": "onChange",
            "type": "(value: T) => void",
            "optional": false,
            "description": "Called once on release when the pointer's nearest slot differs."
          },
          {
            "name": "isDisabled",
            "type": "((index: number) => boolean) | undefined",
            "optional": true,
            "description": "Marks an index as non-draggable/non-selectable."
          },
          {
            "name": "deform",
            "type": "boolean | undefined",
            "optional": true,
            "description": "Disables the elastic deform feedback (still allows selection)."
          },
          {
            "name": "gestureOwner",
            "type": "\"external\" | \"internal\" | undefined",
            "optional": true,
            "description": "Who owns the pointer gesture (`internal` or external `FloatingBar`)."
          },
          {
            "name": "feel",
            "type": "{ slotRadius?: number | undefined; deadZone?: number | undefined; breakaway?: number | undefined; magnetStrength?: number | undefined; } | undefined",
            "optional": true,
            "description": "Overrides the drag-feel constants (snap radius, dead zone, breakaway, magnet)."
          }
        ]
      }
    ],
    "props": [],
    "example": "import { useState } from \"react\";\nimport { useSegmentPillDrag } from \"@ilovecode33/ui\";\n\nconst options = [\"day\", \"week\", \"month\"] as const;\n\nexport function UseSegmentPillDragExample() {\n  const [value, setValue] = useState<(typeof options)[number]>(\"week\");\n  const { trackRef, thumbRef, handlers, thumbStyle } = useSegmentPillDrag({\n    values: options,\n    value,\n    onChange: setValue,\n  });\n\n  return (\n    <div ref={trackRef} role=\"tablist\" {...handlers}>\n      <div ref={thumbRef} style={thumbStyle} />\n      {options.map((option) => (\n        <button key={option} type=\"button\" onClick={() => setValue(option)}>\n          {option}\n        </button>\n      ))}\n    </div>\n  );\n}"
  },
  {
    "name": "useSelectionMode",
    "kind": "hook",
    "description": "Manage multi-selection mode with `selectionModeReducer`. `initial` seeds the\nselected ids while the mode starts inactive. Returns the `active` flag,\n`selectedIds`, and dispatchers for `toggle`, `enter`, `exit`, and `clear`;\nexiting or clearing empties the selection, while entering preserves it.",
    "returnType": "{ active: boolean; selectedIds: readonly string[]; toggle: (id: string) => void; enter: () => void; exit: () => void; clear: () => void; }",
    "parameters": [
      {
        "name": "initial",
        "type": "readonly string[]",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "example": "import { Button, useSelectionMode } from \"@ilovecode33/ui\";\n\nexport function UseSelectionModeExample({ id }: { id: string }) {\n  const selection = useSelectionMode();\n\n  return (\n    <Button\n      variant=\"secondary\"\n      aria-pressed={selection.selectedIds.includes(id)}\n      onClick={() => selection.toggle(id)}\n    >\n      Select photo\n    </Button>\n  );\n}"
  },
  {
    "name": "useTheme",
    "kind": "hook",
    "description": "Return the theme context: `theme`, the resolved `light`/`dark` value,\n`setTheme`, and the global corner-radius preset (`radius` / `setRadius`).\nThrows when used outside `<ThemeProvider>`.",
    "returnType": "ThemeValue",
    "parameters": [],
    "props": [],
    "example": "import { Button, Row, useTheme } from \"@ilovecode33/ui\";\n\nexport function UseThemeExample() {\n  const { resolved, setTheme, radius, setRadius } = useTheme();\n\n  return (\n    <Row>\n      <Button variant=\"secondary\" onClick={() => setTheme(\"system\")}>\n        Theme: {resolved}\n      </Button>\n      <Button\n        variant=\"secondary\"\n        onClick={() => setRadius(radius === \"rounded\" ? \"sharp\" : \"rounded\")}\n      >\n        Radius: {radius}\n      </Button>\n    </Row>\n  );\n}"
  },
  {
    "name": "useThemeChrome",
    "kind": "hook",
    "description": "Keeps the page background and the browser chrome (status bar, browser UI) in\nsync with the resolved theme. The inline `themeBootstrapScript` handles the\nfirst paint; this covers every later switch.",
    "returnType": "void",
    "parameters": [],
    "props": [],
    "example": "import { UIFoundation, useThemeChrome } from \"@ilovecode33/ui\";\n\nfunction AppShell() {\n  useThemeChrome();\n  return <main>Content</main>;\n}\n\nexport function UseThemeChromeExample() {\n  return (\n    <UIFoundation>\n      <AppShell />\n    </UIFoundation>\n  );\n}"
  },
  {
    "name": "useToast",
    "kind": "hook",
    "description": "Single-slot toast host: owns the countdown and drives `Toast` through its\nenter and leave animation. The lifecycle lives in `toastMachine`\n(`@ilovecode33/ui-core`); this hook only interprets it. The message is the\ntoast's identity, `toast.id` is its React identity, and `toast.count` is the\nnumber of identical requests it stands for.",
    "returnType": "ToastController",
    "parameters": [
      {
        "name": "duration",
        "type": "number",
        "optional": false,
        "description": "",
        "options": []
      }
    ],
    "props": [],
    "example": "import { Button, Toast, useToast } from \"@ilovecode33/ui\";\n\nexport function UseToastExample() {\n  const { toast, visible, show, dismiss, handleExited } = useToast();\n\n  return (\n    <>\n      <Button onClick={() => show(\"Changes saved\", \"success\")}>Save</Button>\n      {toast && (\n        <Toast\n          key={toast.id}\n          tone={toast.tone}\n          message={toast.message}\n          visible={visible}\n          duration={0}\n          onDismiss={dismiss}\n          onExited={handleExited}\n        />\n      )}\n    </>\n  );\n}"
  }
];
