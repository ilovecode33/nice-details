import { useState } from "react";
import { TabBar } from "@ilovecode33/ui";

export function TabBarExample() {
  const [tab, setTab] = useState<"overview" | "activity" | "files">("overview");

  return (
    <TabBar
      label="Project sections"
      variant="inline"
      value={tab}
      onChange={setTab}
      items={[
        { value: "overview", label: "Overview" },
        { value: "activity", label: "Activity" },
        { value: "files", label: "Files" },
      ]}
    />
  );
}
