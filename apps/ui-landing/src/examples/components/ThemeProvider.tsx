import { ThemeProvider, ThemeSwitcher } from "@ilovecode33/ui";

export function ThemeProviderExample() {
  return (
    <ThemeProvider defaultTheme="system">
      <ThemeSwitcher />
    </ThemeProvider>
  );
}
