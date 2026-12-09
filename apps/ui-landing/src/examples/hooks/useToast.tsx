import { Button, Toast, useToast } from "@ilovecode33/ui";

export function UseToastExample() {
  const { toast, visible, show, dismiss, handleExited } = useToast();

  return (
    <>
      <Button onClick={() => show("Changes saved", "success")}>Save</Button>
      {toast && (
        <Toast
          key={toast.id}
          tone={toast.tone}
          message={toast.message}
          visible={visible}
          duration={0}
          onDismiss={dismiss}
          onExited={handleExited}
        />
      )}
    </>
  );
}
