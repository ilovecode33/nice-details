import { PhotoGrid, useSelectionMode } from "@ilovecode33/ui";

const photos = [
  { id: "1", alt: "Coastline", emoji: "🌊" },
  { id: "2", alt: "Mountains", emoji: "⛰️" },
  { id: "3", alt: "Forest trail", emoji: "🌲" },
];

export function PhotoGridExample() {
  const selection = useSelectionMode();

  return (
    <PhotoGrid
      items={photos}
      selectionMode={selection.active}
      selectedIds={selection.selectedIds}
      onToggle={selection.toggle}
      label="Trip photos"
    />
  );
}
