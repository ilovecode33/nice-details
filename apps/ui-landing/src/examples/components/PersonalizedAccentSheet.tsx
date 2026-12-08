import { useState } from "react";
import { Button, PersonalizedAccentSheet, useAccent, useTheme } from "@ilovecode33/ui";

export function PersonalizedAccentSheetExample() {
  const [open, setOpen] = useState(false);
  const { customAccent, setAccent, setCustomAccent } = useAccent();
  const { resolved } = useTheme();

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Personalize accent
      </Button>
      <PersonalizedAccentSheet
        open={open}
        existingConfig={customAccent}
        resolvedTheme={resolved}
        onUseExisting={() => {
          setAccent("custom");
          setOpen(false);
        }}
        onConfirm={(config) => {
          setCustomAccent(config);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
