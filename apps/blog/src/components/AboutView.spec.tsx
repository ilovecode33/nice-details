import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { AboutView } from "./AboutView";

afterEach(cleanup);

describe("AboutView", () => {
  test("renders the about summary, preference controls, and app version", () => {
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <AboutView />
      </UIFoundation>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Language" })).toBeInTheDocument();
    expect(screen.getByText("Preferences")).toBeInTheDocument();
    expect(screen.getByText("App info")).toBeInTheDocument();
  });

  test("portals the accent menu outside the preferences card so sibling cards cannot cover it", () => {
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <AboutView />
      </UIFoundation>,
    );

    const accentTrigger = screen.getByRole("combobox", { name: "Accent color" });
    const preferencesCard = accentTrigger.closest('[data-ui="card"]');
    fireEvent.click(accentTrigger);

    const menu = screen.getByRole("listbox", { name: "Accent color" });
    expect(preferencesCard?.contains(menu)).toBe(false);
    expect(menu.parentElement).toBe(document.body);
  });
});
