import { Button, FloatingBar } from "@ilovecode33/ui";

export function FloatingBarExample() {
  return (
    <FloatingBar position="bottom" label="Selection actions">
      <Button variant="secondary" size="compact">
        Share
      </Button>
      <Button variant="primary" size="compact">
        Done
      </Button>
    </FloatingBar>
  );
}
