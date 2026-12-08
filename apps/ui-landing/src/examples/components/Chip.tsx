import { useState } from "react";
import { Chip } from "@ilovecode33/ui";

export function ChipExample() {
  const [selected, setSelected] = useState(false);

  return (
    <Chip selected={selected} onClick={() => setSelected((prev) => !prev)}>
      Favorites
    </Chip>
  );
}
