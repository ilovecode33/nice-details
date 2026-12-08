import { Button, Row, useTheme } from "@ilovecode33/ui";

export function UseThemeExample() {
  const { resolved, setTheme, radius, setRadius } = useTheme();

  return (
    <Row>
      <Button variant="secondary" onClick={() => setTheme("system")}>
        Theme: {resolved}
      </Button>
      <Button
        variant="secondary"
        onClick={() => setRadius(radius === "rounded" ? "sharp" : "rounded")}
      >
        Radius: {radius}
      </Button>
    </Row>
  );
}
