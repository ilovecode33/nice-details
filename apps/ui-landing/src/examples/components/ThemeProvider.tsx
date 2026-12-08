import { Button, ThemeProvider, ThemeSwitcher } from "@ilovecode33/ui";

export function ThemeProviderExample() {
  return (
    <ThemeProvider defaultTheme="system" defaultRadius="rounded">
      <ThemeSwitcher />
      <Button variant="primary">Save changes</Button>
    </ThemeProvider>
  );
}
