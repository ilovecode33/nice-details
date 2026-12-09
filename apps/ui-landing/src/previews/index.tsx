import type { ComponentType } from "react";
import type { Translate } from "../i18n";
import {
  AccentSwitcherPreview,
  PersonalizedAccentSheetPreview,
  ThemeProviderPreview,
  ThemeSwitcherPreview,
  UIFoundationPreview,
} from "./foundationPreviews";
import {
  ButtonPreview,
  CalendarPreview,
  DatePickerPreview,
  DateRangePickerPreview,
  FormFieldPreview,
  NumberFieldPreview,
  SearchBarPreview,
  SwitchPreview,
  TextAreaPreview,
  TextInputPreview,
} from "./inputPreviews";
import { CarouselPreview, PhotoGridPreview } from "./mediaPreviews";
import {
  BannerPreview,
  BreadcrumbPreview,
  DisclosurePreview,
  DockNavigationPreview,
  ListPreview,
  TabBarPreview,
  ToastPreview,
} from "./navigationFeedbackPreviews";
import {
  ActionSheetPreview,
  AlertDialogPreview,
  PopoverPreview,
  SheetPreview,
  WatermarkPreview,
} from "./overlayPreviews";
import {
  CheckboxPreview,
  ChipPreview,
  RadioGroupPreview,
  SegmentedPreview,
  SelectPreview,
  SliderRowPreview,
  StepperPreview,
} from "./selectionPreviews";

const REFERENCE_PREVIEWS: Record<string, ComponentType<{ t: Translate }>> = {
  Button: ButtonPreview,
  TextInput: TextInputPreview,
  TextArea: TextAreaPreview,
  NumberField: NumberFieldPreview,
  DatePicker: DatePickerPreview,
  DateRangePicker: DateRangePickerPreview,
  Calendar: CalendarPreview,
  SearchBar: SearchBarPreview,
  FormField: FormFieldPreview,
  Switch: SwitchPreview,
  Segmented: SegmentedPreview,
  Select: SelectPreview,
  Checkbox: CheckboxPreview,
  RadioGroup: RadioGroupPreview,
  Chip: ChipPreview,
  Stepper: StepperPreview,
  SliderRow: SliderRowPreview,
  Breadcrumb: BreadcrumbPreview,
  TabBar: TabBarPreview,
  List: ListPreview,
  Disclosure: DisclosurePreview,
  Banner: BannerPreview,
  Toast: ToastPreview,
  Sheet: SheetPreview,
  ActionSheet: ActionSheetPreview,
  AlertDialog: AlertDialogPreview,
  Popover: PopoverPreview,
  Watermark: WatermarkPreview,
  ThemeProvider: ThemeProviderPreview,
  ThemeSwitcher: ThemeSwitcherPreview,
  AccentSwitcher: AccentSwitcherPreview,
  PersonalizedAccentSheet: PersonalizedAccentSheetPreview,
  UIFoundation: UIFoundationPreview,
  DockNavigation: DockNavigationPreview,
  PhotoGrid: PhotoGridPreview,
  Carousel: CarouselPreview,
};

export function hasReferencePreview(name: string): boolean {
  return name in REFERENCE_PREVIEWS;
}

export function ReferencePreview({ name, t }: { name: string; t: Translate }) {
  const Preview = REFERENCE_PREVIEWS[name];
  return Preview ? <Preview t={t} /> : null;
}
