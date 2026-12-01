import { describe, expect, test } from "@rstest/core";
import { render, screen } from "@testing-library/react";
import { useAccent } from "../hooks/useAccent";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { AccentProvider } from "./AccentProvider";
import { ThemeProvider } from "./ThemeProvider";

function SnapshotAccentProbe() {
  const { accent } = useAccent();
  return <span>{accent}</span>;
}

describe("AccentProvider", () => {
  test("exposes the default accent to consumers", () => {
    let seen = "";
    function Probe() {
      const { accent } = useAccent();
      seen = accent;
      return <span>{accent}</span>;
    }
    render(
      <ThemeProvider>
        <AccentProvider>
          <Probe />
        </AccentProvider>
      </ThemeProvider>,
    );
    expect(seen).toBeTruthy();
    expect(screen.getByText(seen)).toBeInTheDocument();
  });

  test("falls back to defaultAccent when persisted storage is invalid", () => {
    window.localStorage.setItem("gallery.accent", "unknown-palette");
    function Probe() {
      const { accent } = useAccent();
      return <span>{accent}</span>;
    }
    render(
      <ThemeProvider>
        <AccentProvider defaultAccent="serenity">
          <Probe />
        </AccentProvider>
      </ThemeProvider>,
    );
    expect(screen.getByText("serenity")).toBeInTheDocument();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <ThemeProvider>
        <AccentProvider>
          <SnapshotAccentProbe />
        </AccentProvider>
      </ThemeProvider>,
    );
  });
});
