import { FormField, TextInput } from "@ilovecode33/ui";

export function FormFieldExample() {
  return (
    <FormField label="Workspace name" hint="Up to 32 characters">
      <TextInput id="workspace-name" name="workspaceName" placeholder="Design team" />
    </FormField>
  );
}
