import { FormField, TextInput } from "@ilovecode33/ui";

export function FormFieldExample() {
  return (
    <FormField
      label="Workspace name"
      hint="Up to 32 characters"
      error={["Must be at least 4 characters", "Use letters, numbers, or spaces only"]}
    >
      <TextInput id="workspace-name" name="workspaceName" placeholder="Design team" />
    </FormField>
  );
}
