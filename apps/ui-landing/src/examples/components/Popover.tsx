import { useState } from "react";
import { Button, Popover } from "@ilovecode33/ui";

export function PopoverExample() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button variant="secondary" onClick={() => setOpen((prev) => !prev)}>
        Filter options
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} label="Filter options">
        <p>Show recent updates only</p>
      </Popover>
    </div>
  );
}
