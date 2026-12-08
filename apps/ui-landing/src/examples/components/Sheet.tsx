import { useState } from "react";
import { Button, Sheet } from "@ilovecode33/ui";

export function SheetExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit details
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Album details">
        <p>Rename the album or update its sharing settings.</p>
      </Sheet>
    </>
  );
}
