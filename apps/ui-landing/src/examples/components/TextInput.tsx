import { FormField, TextInput } from "@ilovecode33/ui";

export function TextInputExample() {
  return (
    <FormField label="Album name" hint="Up to 20 characters">
      <TextInput id="album-name" name="albumName" placeholder="Album name" />
    </FormField>
  );
}
