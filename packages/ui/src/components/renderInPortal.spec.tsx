import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { ActionSheet } from "./ActionSheet";
import { AlertDialog } from "./AlertDialog";
import { Card } from "./Card";
import { PhotoViewer } from "./PhotoViewer";
import { Sheet } from "./Sheet";
import { Toast } from "./Toast";
import foundationStyles from "./UIFoundation.module.css";

const noop = () => {};

describe("overlay portals", () => {
  test("Toast, Sheet, AlertDialog, ActionSheet, and PhotoViewer portal directly under document.body even inside Card", () => {
    const { container } = render(
      <Card title="Host card">
        <Toast visible message="Global toast" />
        <Sheet open title="Global sheet" onClose={noop}>
          Sheet body
        </Sheet>
        <AlertDialog
          open
          title="Global dialog"
          message="Dialog body"
          onClose={noop}
          onConfirm={noop}
        />
        <ActionSheet
          open
          title="Global actions"
          actions={[{ label: "Share", onSelect: noop }]}
          onClose={noop}
        />
        <PhotoViewer
          items={[{ id: "p1", alt: "Sunset", emoji: "🌅" }]}
          index={0}
          onIndexChange={noop}
          onClose={noop}
        />
      </Card>,
    );

    const toast = screen.getByRole("status");
    const sheet = screen.getByRole("dialog", { name: "Global sheet" });
    const alertDialog = screen.getByRole("dialog", { name: "Global dialog" });
    const actionSheet = screen.getByRole("dialog", { name: "Global actions" });
    const viewer = screen.getByRole("dialog", { name: "Photo viewer" });

    for (const overlay of [toast, sheet, alertDialog, actionSheet, viewer]) {
      const wrapper = overlay.parentElement;
      expect(wrapper).not.toBeNull();
      expect(wrapper?.classList.contains(foundationStyles["ui-foundation"])).toBe(true);
      expect(wrapper?.parentElement).toBe(document.body);
      expect(container.contains(overlay)).toBe(false);
    }
  });
});
