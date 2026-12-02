import type { ComponentType } from "react";
import {
  ButtonPreview,
  FormFieldPreview,
  SwitchPreview,
  TextAreaPreview,
  TextInputPreview,
} from "./inputPreviews";
import {
  BannerPreview,
  DisclosurePreview,
  DockNavigationPreview,
  ListPreview,
  TabBarPreview,
  ToastPreview,
} from "./navigationFeedbackPreviews";
import {
  ActionSheetPreview,
  AlertDialogPreview,
  CarouselPreview,
  PhotoGridPreview,
  PopoverPreview,
  SheetPreview,
} from "./overlayMediaPreviews";
import {
  CheckboxPreview,
  ChipPreview,
  RadioGroupPreview,
  SegmentedPreview,
  SelectPreview,
  SliderRowPreview,
  StepperPreview,
} from "./selectionPreviews";
import type { PreviewProps, Translate } from "./types";

const REFERENCE_PREVIEWS: Record<string, ComponentType<PreviewProps>> = {
  Button: ButtonPreview,
  TextInput: TextInputPreview,
  TextArea: TextAreaPreview,
  FormField: FormFieldPreview,
  Switch: SwitchPreview,
  Segmented: SegmentedPreview,
  Select: SelectPreview,
  Checkbox: CheckboxPreview,
  RadioGroup: RadioGroupPreview,
  Chip: ChipPreview,
  Stepper: StepperPreview,
  SliderRow: SliderRowPreview,
  TabBar: TabBarPreview,
  List: ListPreview,
  Disclosure: DisclosurePreview,
  Banner: BannerPreview,
  Toast: ToastPreview,
  Sheet: SheetPreview,
  ActionSheet: ActionSheetPreview,
  AlertDialog: AlertDialogPreview,
  Popover: PopoverPreview,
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
