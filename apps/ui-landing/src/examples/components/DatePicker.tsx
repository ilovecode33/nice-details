import { DatePicker, FormField } from "@ilovecode33/ui";

export function DatePickerExample() {
  return (
    <FormField label="Target date">
      <DatePicker id="target-date" name="targetDate" defaultValue="2026-06-30" />
    </FormField>
  );
}
