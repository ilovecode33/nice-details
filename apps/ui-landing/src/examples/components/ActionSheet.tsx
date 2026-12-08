import { useState } from "react";
import { ActionSheet, Button } from "@ilovecode33/ui";

export function ActionSheetExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        More actions
      </Button>
      <ActionSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Album options"
        actions={[
          { label: "Share link", onSelect: () => setOpen(false) },
          { label: "Delete album", destructive: true, onSelect: () => setOpen(false) },
        ]}
      />
    </>
  );
}
