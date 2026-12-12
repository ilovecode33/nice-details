import type { TranslationKey } from "./i18n";

export type ComponentTier = "T0" | "T1" | "T2";

/**
 * Extensible status flags surfaced in the Reference detail title, sidebar,
 * and Roadmap. Add new union members and entries in `COMPONENT_STATUS_META`
 * as needed (e.g. `"beta"` or `"deprecated"`).
 */
export type ComponentStatus = "experimental";

export interface ComponentStatusMeta {
  readonly icon: string;
  readonly labelKey: TranslationKey;
  readonly tone: "neutral" | "accent" | "success" | "danger";
}

export const COMPONENT_TIERS: readonly ComponentTier[] = ["T0", "T1", "T2"];

export const COMPONENT_STATUS_META: Record<ComponentStatus, ComponentStatusMeta> = {
  experimental: {
    icon: "🧪",
    labelKey: "reference.statusExperimental",
    tone: "neutral",
  },
};

const T0_COMPONENTS = new Set([
  "AccentProvider",
  "AccentSwitcher",
  "AlertDialog",
  "Badge",
  "Banner",
  "Breadcrumb",
  "Button",
  "Calendar",
  "Card",
  "Checkbox",
  "DatePicker",
  "DateRangePicker",
  "Disclosure",
  "Divider",
  "DockNavigation",
  "EmptyState",
  "Field",
  "FormField",
  "Link",
  "NumberField",
  "PersonalizedAccentSheet",
  "ProgressBar",
  "RadioGroup",
  "Row",
  "SearchBar",
  "Segmented",
  "Select",
  "Sheet",
  "Stack",
  "Switch",
  "TextArea",
  "TextInput",
  "ThemeProvider",
  "ThemeSwitcher",
  "Toast",
  "UIFoundation",
]);

const T2_COMPONENTS = new Set([
  "AspectImage",
  "Avatar",
  "Carousel",
  "PhotoGrid",
  "PhotoViewer",
  "Thumbnail",
]);

const COMPONENT_STATUSES: Readonly<Record<string, readonly ComponentStatus[]>> = {
  ActionSheet: ["experimental"],
  ActivityIndicator: ["experimental"],
  Chip: ["experimental"],
  List: ["experimental"],
  ListRow: ["experimental"],
  NavBar: ["experimental"],
  Skeleton: ["experimental"],
  Stat: ["experimental"],
  StatusStat: ["experimental"],
  TabBar: ["experimental"],
  Watermark: ["experimental"],
};

export function getComponentTier(name: string): ComponentTier {
  if (T0_COMPONENTS.has(name)) return "T0";
  if (T2_COMPONENTS.has(name)) return "T2";
  return "T1";
}

export function getComponentStatuses(name: string): readonly ComponentStatus[] {
  return COMPONENT_STATUSES[name] ?? [];
}
