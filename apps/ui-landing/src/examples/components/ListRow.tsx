import { useState } from "react";
import { ListRow } from "@ilovecode33/ui";

export function ListRowExample() {
  const [selected, setSelected] = useState(false);

  return (
    <ListRow
      item={{ id: "sync", title: "Cloud sync", subtitle: "Last synced just now" }}
      selected={selected}
      onSelect={() => setSelected((prev) => !prev)}
    />
  );
}
