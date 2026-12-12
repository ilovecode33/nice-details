/**
 * UI barrel — now backed by the local @ilovecode33/ui library.
 *
 * The library was extracted from this app, so its tokens, class names, storage
 * keys and component APIs are source-compatible. The only pieces kept locally
 * are the Theme/Accessibility switchers, which need this app's i18n `t()` for
 * labels; a thin wrapper passes translated labels into the library switchers.
 */

export {
  Button,
  Card,
  Stack,
  Row,
  Segmented,
  SliderRow,
  Switch,
  Field,
  Select,
  TextInput,
  Stat,
  StatusStat,
  EmptyState,
  Sheet,
  Divider,
  Badge,
  Chip,
  NavBar,
  TabBar,
  Disclosure,
  ListRow,
  Link,
  List,
  FormField,
  TextArea,
  NumberField,
  DatePicker,
  SearchBar,
  Checkbox,
  RadioGroup,
  Toast,
  Banner,
  ActivityIndicator,
  Skeleton,
  ProgressBar,
  ActionSheet,
  AlertDialog,
  Popover,
  AspectImage,
  Thumbnail,
  Avatar,
  PhotoGrid,
  PhotoViewer,
  Carousel,
  useSelectionMode,
  GlassSurface,
  FloatingBar,
  DockNavigation,
  usePrefersReducedMotion,
  useDeform,
  Deformable,
  UIFoundation,
  useLocale,
} from "@ilovecode33/ui";

// Theme + Accent come from the library (same storage keys / CSS variables).
export {
  ThemeProvider,
  useTheme,
  ThemeSwitcher as LibraryThemeSwitcher,
  DEFAULT_THEME,
} from "@ilovecode33/ui";
export type { Theme } from "@ilovecode33/ui-types";
export {
  AccentProvider,
  useAccent,
  AccentSwitcher as LibraryAccentSwitcher,
  ACCENTS,
  ACCENT_PALETTES,
  DEFAULT_ACCENT,
} from "@ilovecode33/ui";
export type { Accent } from "@ilovecode33/ui";

// i18n-aware switchers: provide translated labels to the library components.
export { ThemeSwitcher } from "./ThemeSwitcher";
export { AccentSwitcher } from "./AccentSwitcher";
