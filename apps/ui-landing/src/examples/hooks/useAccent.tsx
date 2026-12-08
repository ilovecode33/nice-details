import { Button, useAccent } from "@ilovecode33/ui";

export function UseAccentExample() {
  const { accent, setAccent } = useAccent();

  return (
    <Button variant="secondary" onClick={() => setAccent("serenity")}>
      Accent: {accent}
    </Button>
  );
}
