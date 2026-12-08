import { Button, useTheme } from "@ilovecode33/ui";

export function UseThemeExample() {
  const { resolved, setTheme } = useTheme();

  return (
    <Button variant="secondary" onClick={() => setTheme("system")}>
      Theme: {resolved}
    </Button>
  );
}
