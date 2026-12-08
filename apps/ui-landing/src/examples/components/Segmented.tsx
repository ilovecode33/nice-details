import { useState } from "react";
import { Segmented } from "@ilovecode33/ui";

export function SegmentedExample() {
  const [view, setView] = useState<"grid" | "list">("grid");

  return (
    <Segmented
      label="Layout"
      value={view}
      onChange={setView}
      options={[
        { value: "grid", label: "Grid" },
        { value: "list", label: "List" },
      ]}
    />
  );
}
