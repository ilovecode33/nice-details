import { useState } from "react";
import { Button, PhotoViewer } from "@ilovecode33/ui";

const photos = [
  { id: "1", alt: "Coastline", emoji: "🌊" },
  { id: "2", alt: "Mountains", emoji: "⛰️" },
];

export function PhotoViewerExample() {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      <Button variant="secondary" onClick={() => setIndex(0)}>
        Open viewer
      </Button>
      {index !== null && (
        <PhotoViewer
          items={photos}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setIndex(null)}
          title="Trip album"
        />
      )}
    </>
  );
}
