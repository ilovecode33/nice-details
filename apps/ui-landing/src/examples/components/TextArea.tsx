import { FormField, TextArea } from "@ilovecode33/ui";

export function TextAreaExample() {
  return (
    <FormField label="Notes" hint="Optional description">
      <TextArea id="notes" name="notes" rows={4} placeholder="Add notes" />
    </FormField>
  );
}
