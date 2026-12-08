import { useState } from "react";
import { Button, Toast } from "@ilovecode33/ui";

export function ToastExample() {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setVisible(true)}>
        Show toast
      </Button>
      <Toast
        tone="success"
        message="Draft saved"
        visible={visible}
        onDismiss={() => setVisible(false)}
      />
    </>
  );
}
