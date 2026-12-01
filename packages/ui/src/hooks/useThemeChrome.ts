import { useEffect } from "react";
import { useTheme } from "./useTheme";
import { applyThemeChrome } from "../theme";

/**
 * Keeps the page background and the browser chrome (status bar, browser UI) in
 * sync with the resolved theme. The inline `themeBootstrapScript` handles the
 * first paint; this covers every later switch.
 */
export function useThemeChrome(): void {
  const { resolved } = useTheme();
  useEffect(() => {
    applyThemeChrome(resolved);
  }, [resolved]);
}
