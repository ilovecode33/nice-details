import { UIFoundation, useThemeChrome } from "@ilovecode33/ui";

function AppShell() {
  useThemeChrome();
  return <main>Content</main>;
}

export function UseThemeChromeExample() {
  return (
    <UIFoundation>
      <AppShell />
    </UIFoundation>
  );
}
