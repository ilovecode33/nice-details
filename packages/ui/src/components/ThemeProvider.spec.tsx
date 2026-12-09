import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useTheme } from "../hooks/useTheme";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { ThemeProvider } from "./ThemeProvider";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-radius");
});

function SnapshotThemeProbe() {
  const { theme } = useTheme();
  return <span>{theme}</span>;
}

describe("ThemeProvider", () => {
  test("exposes the default theme and radius to consumers", () => {
    let seenTheme = "";
    let seenRadius = "";
    function Probe() {
      const { theme, radius } = useTheme();
      seenTheme = theme;
      seenRadius = radius;
      return (
        <span>
          {theme}:{radius}
        </span>
      );
    }
    render(
      <ThemeProvider defaultTheme="dark" defaultRadius="rounded">
        <Probe />
      </ThemeProvider>,
    );
    expect(seenTheme).toBe("dark");
    expect(seenRadius).toBe("rounded");
    expect(screen.getByText("dark:rounded")).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-radius")).toBe("rounded");
    expect(window.localStorage.getItem("gallery.radius")).toBe("rounded");
  });

  test("switches and persists all three radius tiers (sharp, default, rounded)", () => {
    function Controls() {
      const { radius, setRadius } = useTheme();
      return (
        <div>
          <span data-testid="radius-value">{radius}</span>
          <button type="button" onClick={() => setRadius("sharp")}>
            Sharp
          </button>
          <button type="button" onClick={() => setRadius("rounded")}>
            Rounded
          </button>
          <button type="button" onClick={() => setRadius("default")}>
            Default
          </button>
        </div>
      );
    }
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("radius-value")).toHaveTextContent("default");
    expect(document.documentElement.getAttribute("data-radius")).toBe("default");

    fireEvent.click(screen.getByRole("button", { name: "Sharp" }));
    expect(screen.getByTestId("radius-value")).toHaveTextContent("sharp");
    expect(document.documentElement.getAttribute("data-radius")).toBe("sharp");
    expect(window.localStorage.getItem("gallery.radius")).toBe("sharp");

    fireEvent.click(screen.getByRole("button", { name: "Rounded" }));
    expect(screen.getByTestId("radius-value")).toHaveTextContent("rounded");
    expect(document.documentElement.getAttribute("data-radius")).toBe("rounded");
    expect(window.localStorage.getItem("gallery.radius")).toBe("rounded");
  });

  test("falls back to defaultTheme and defaultRadius when persisted storage is invalid", () => {
    window.localStorage.setItem("gallery.theme", "sepia");
    window.localStorage.setItem("gallery.radius", "ultra");
    function Probe() {
      const { theme, radius } = useTheme();
      return (
        <span>
          {theme}:{radius}
        </span>
      );
    }
    render(
      <ThemeProvider defaultTheme="light" defaultRadius="sharp">
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText("light:sharp")).toBeInTheDocument();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <ThemeProvider defaultTheme="dark">
        <SnapshotThemeProbe />
      </ThemeProvider>,
    );
  });
});
