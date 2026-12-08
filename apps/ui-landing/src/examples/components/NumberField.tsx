import { FormField, NumberField } from "@ilovecode33/ui";

export function NumberFieldExample() {
  return (
    <FormField label="Quarterly target">
      <NumberField id="target" name="target" min={0} max={100} defaultValue={80} />
    </FormField>
  );
}
