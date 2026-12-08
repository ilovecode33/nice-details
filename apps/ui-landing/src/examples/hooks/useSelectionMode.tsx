import { Button, useSelectionMode } from "@ilovecode33/ui";

export function UseSelectionModeExample({ id }: { id: string }) {
  const selection = useSelectionMode();

  return (
    <Button
      variant="secondary"
      aria-pressed={selection.selectedIds.includes(id)}
      onClick={() => selection.toggle(id)}
    >
      Select photo
    </Button>
  );
}
