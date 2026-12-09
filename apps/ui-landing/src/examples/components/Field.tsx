import { Field, TextInput } from "@ilovecode33/ui";

export function FieldExample() {
  return (
    <Field label="Display name" hint="Shown on shared boards">
      <TextInput id="display-name" name="displayName" placeholder="Alex Lin" />
    </Field>
  );
}
