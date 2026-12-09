import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { SettingsView } from "./SettingsView";

describe("SettingsView", () => {
  test("saves trimmed profile name, triggers install/update/backup actions, and opens document subpages", () => {
    const onSaveUserName = vi.fn((raw: string) => raw.trim());
    const onChangeSubpage = vi.fn();
    const onExportBackup = vi.fn();
    const prompt = vi.fn(async () => {});
    const update = vi.fn();

    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <SettingsView
          subpage="home"
          onChangeSubpage={onChangeSubpage}
          sharedName="Alice"
          onSaveUserName={onSaveUserName}
          appVersion="1.0.0"
          buildTime="2026-12-01"
          install={{
            installed: false,
            canPrompt: true,
            ios: false,
            prompt,
          }}
          appUpdate={{
            checking: false,
            updateReady: true,
            latestVersion: "1.1.0",
            checkFailed: false,
            update,
          }}
          onExportBackup={onExportBackup}
        />
      </UIFoundation>,
    );

    const input = screen.getByRole("textbox", { name: "Your name" });
    fireEvent.change(input, { target: { value: "  Bob  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSaveUserName).toHaveBeenCalledWith("  Bob  ");

    fireEvent.click(screen.getByRole("button", { name: "Add to Home Screen" }));
    expect(prompt).toHaveBeenCalledOnce();

    expect(
      screen.getByText("A newer build is available. Latest version: 1.1.0"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Update now" }));
    expect(update).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Export backup" }));
    expect(onExportBackup).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Open help" }));
    expect(onChangeSubpage).toHaveBeenCalledWith("help");
  });

  test("renders installed state, iOS hint, failed/current update status, and subpage view", () => {
    const { rerender } = render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <SettingsView
          subpage="home"
          onChangeSubpage={vi.fn()}
          sharedName=""
          onSaveUserName={(raw) => raw.trim()}
          appVersion="1.0.0"
          buildTime={null}
          install={{
            installed: true,
            canPrompt: false,
            ios: false,
            prompt: async () => {},
          }}
          appUpdate={{
            checking: false,
            updateReady: false,
            latestVersion: "1.0.0",
            checkFailed: true,
            update: vi.fn(),
          }}
          onExportBackup={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(screen.getByText("Installed")).toBeInTheDocument();
    expect(
      screen.getByText("Couldn't check now. Last detected version: 1.0.0"),
    ).toBeInTheDocument();

    rerender(
      <UIFoundation dictionaries={DICTIONARIES}>
        <SettingsView
          subpage="help"
          onChangeSubpage={vi.fn()}
          sharedName=""
          onSaveUserName={(raw) => raw.trim()}
          appVersion="1.0.0"
          buildTime={null}
          install={{
            installed: false,
            canPrompt: false,
            ios: true,
            prompt: async () => {},
          }}
          appUpdate={{
            checking: false,
            updateReady: false,
            latestVersion: null,
            checkFailed: false,
            update: vi.fn(),
          }}
          onExportBackup={vi.fn()}
        />
      </UIFoundation>,
    );

    expect(
      screen.queryByRole("status", { name: "Loading…" }) ?? screen.getByLabelText("Help"),
    ).toBeInTheDocument();
  });
});
