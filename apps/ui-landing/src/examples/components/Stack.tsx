import { Badge, Stack } from "@ilovecode33/ui";

export function StackExample() {
  return (
    <Stack gap="md">
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="success">Published</Badge>
    </Stack>
  );
}
