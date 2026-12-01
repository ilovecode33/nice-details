import { expect, test } from "@playwright/test";
import { expectPreviewScreenshot, loadReference } from "./helpers";

test.describe("Reference overlays & media", () => {
  test("Sheet opens, dismisses via Escape and action button", async ({ page }) => {
    const preview = await loadReference(page, "Sheet");
    await preview.getByRole("button", { name: "Open sheet" }).click();

    const dialog = page.getByRole("dialog", { name: "Library features" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(preview.getByRole("status")).toHaveText("Last outcome: Close");

    await preview.getByRole("button", { name: "Open sheet" }).click();
    await dialog.getByRole("button", { name: "Got it" }).click();
    await expect(dialog).toBeHidden();
    await expect(preview.getByRole("status")).toHaveText("Last outcome: Got it");
  });

  test("ActionSheet selects destructive action and cancels cleanly", async ({ page }) => {
    const preview = await loadReference(page, "ActionSheet");
    await preview.getByRole("button", { name: "More actions" }).click();

    const dialog = page.getByRole("dialog", { name: "More actions" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Remove from library" }).click();
    await expect(dialog).toBeHidden();
    await expect(preview.getByRole("status")).toHaveText("Last outcome: Remove from library");

    await preview.getByRole("button", { name: "More actions" }).click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
  });

  test("AlertDialog confirms deletion and matches compact panel visual @visual", async ({
    page,
  }) => {
    const preview = await loadReference(page, "AlertDialog");
    await preview.getByRole("button", { name: "Confirmation" }).click();

    const dialog = page.getByRole("dialog", { name: "Delete photo?" });
    const panel = dialog.locator('[class*="ui-alertdialog__panel"]');
    await expect(panel).toBeVisible();
    await expectPreviewScreenshot(page, panel, "reference-alertdialog-panel.png");

    await panel.getByRole("button", { name: "Delete" }).click();
    await expect(dialog).toBeHidden();
    await expect(preview.getByRole("status")).toHaveText("Last outcome: Delete");
  });

  test("Popover toggles open and dismisses via Escape", async ({ page }) => {
    const preview = await loadReference(page, "Popover");
    await preview.getByRole("button", { name: "Popover" }).click();

    const popover = page.getByRole("dialog", { name: "Tips" });
    await expect(popover).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
  });

  test("PhotoGrid toggles selection, clears selection, and matches tight visual @visual", async ({
    page,
  }) => {
    const preview = await loadReference(page, "PhotoGrid");
    await preview.getByRole("button", { name: "Select photos" }).click();

    await preview.getByRole("button", { name: "Select Mountains at sunrise" }).click();
    await preview.getByRole("button", { name: "Select Ocean coast" }).click();
    await expect(preview.getByRole("status")).toHaveText("Selected: 2");

    await expectPreviewScreenshot(page, preview, "reference-photogrid-selected.png");

    await preview.getByRole("button", { name: "Clear selection" }).click();
    await expect(preview.getByRole("status")).toHaveText("Selected: 0");
  });

  test("Carousel navigates slides forward and backward", async ({ page }) => {
    const preview = await loadReference(page, "Carousel");
    await expect(preview.getByRole("status")).toHaveText("1 / 4: Mountains at sunrise");

    await preview.getByRole("button", { name: "Next slide" }).click();
    await expect(preview.getByRole("status")).toHaveText("2 / 4: Ocean coast");

    await preview.getByRole("button", { name: "Previous slide" }).click();
    await expect(preview.getByRole("status")).toHaveText("1 / 4: Mountains at sunrise");
  });
});
