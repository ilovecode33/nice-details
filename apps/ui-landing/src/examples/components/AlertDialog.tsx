import { useState } from "react";
import { AlertDialog, Button } from "@ilovecode33/ui";

export function AlertDialogExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete draft
      </Button>
      <AlertDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete draft?"
        message="This removes the unsaved draft from your device."
        confirmLabel="Delete"
        destructive
        onConfirm={() => setOpen(false)}
      />
    </>
  );
}
