import { useState } from "react";
import { DockNavigation } from "@ilovecode33/ui";

const items = [
  { id: "home", label: "Home" },
  { id: "library", label: "Library" },
  { id: "settings", label: "Settings" },
];

export function DockNavigationExample() {
  const [activeId, setActiveId] = useState("home");

  return (
    <DockNavigation
      items={items}
      activeId={activeId}
      onSelect={setActiveId}
      label="Primary navigation"
    />
  );
}
