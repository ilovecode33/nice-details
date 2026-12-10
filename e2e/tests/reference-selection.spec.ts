import { expect, test } from "@playwright/test";
import { expectPreviewScreenshot, loadReference } from "./helpers";

test.describe("Reference selection & input controls", () => {
  test("Switch toggles aria-checked and status @visual", async ({ page }) => {
    const preview = await loadReference(page, "Switch");
    const toggle = preview.getByRole("switch", { name: "Auto backup" });

    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(preview.getByRole("status")).toHaveText("Disabled");

    await expectPreviewScreenshot(page, preview, "reference-switch-off.png");
  });

  test("Segmented switches selected tab and blocks disabled option", async ({ page }) => {
    const preview = await loadReference(page, "Segmented");
    const activeTab = preview.getByRole("tab", { name: "Active" });
    const disabledTab = preview.getByRole("tab", { name: "Disabled" });

    await expect(disabledTab).toBeDisabled();
    await activeTab.click();
    await expect(activeTab).toHaveAttribute("aria-selected", "true");
    await expect(preview.getByRole("status")).toHaveText("Active");
  });

  test("Select supports click selection, Escape close, and tight snapshot @visual", async ({
    page,
  }) => {
    const preview = await loadReference(page, "Select");
    const toneSelect = preview.getByRole("combobox", { name: "Photo tone", exact: true });
    const disabledSelect = preview.getByRole("combobox", { name: "Photo tone (Disabled)" });

    await expect(disabledSelect).toBeDisabled();
    await expectPreviewScreenshot(page, preview, "reference-select-closed.png");

    await toneSelect.click();
    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    await listbox.getByRole("option", { name: "Violet" }).click();

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText("Violet");
    await expect(preview.getByRole("status")).toHaveText("Current tone: Violet");

    await toneSelect.click();
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(listbox).toBeHidden();
  });

  test("Select opens on vertical drag and commits the option released over", async ({ page }) => {
    const preview = await loadReference(page, "Select");
    const toneSelect = preview.getByRole("combobox", { name: "Photo tone", exact: true });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 42, { steps: 8 });

    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();

    const oceanOption = listbox.getByRole("option", { name: "Ocean blue" });
    const optBox = await oceanOption.boundingBox();
    expect(optBox).not.toBeNull();

    await page.mouse.move(optBox!.x + optBox!.width / 2, optBox!.y + optBox!.height / 2, {
      steps: 6,
    });
    await page.mouse.up();

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText("Ocean blue");
    await expect(preview.getByRole("status")).toHaveText("Current tone: Ocean blue");
  });

  test("Select ignores a quick touch swipe and opens only after the 450ms long press", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "Touch long-press protection applies to touch pointers");
    const preview = await loadReference(page, "Select");
    const toneSelect = preview.getByRole("combobox", { name: "Photo tone", exact: true });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = Math.round(box!.x + box!.width / 2);
    const startY = Math.round(box!.y + box!.height / 2);
    const cdp = await page.context().newCDPSession(page);
    const listbox = page.getByRole("listbox");

    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: startX, y: startY, id: 1 }],
    });
    await page.waitForTimeout(80);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: startX, y: startY + 45, id: 1 }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(listbox).toBeHidden();

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const freshBox = await toneSelect.boundingBox();
    const holdX = Math.round(freshBox!.x + freshBox!.width / 2);
    const holdY = Math.round(freshBox!.y + freshBox!.height / 2);

    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: holdX, y: holdY, id: 2 }],
    });
    await page.waitForTimeout(520);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: holdX, y: holdY + 45, id: 2 }],
    });

    await expect(listbox).toBeVisible();

    const forestOption = listbox.getByRole("option", { name: "Forest green" });
    const optBox = await forestOption.boundingBox();
    expect(optBox).not.toBeNull();

    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: Math.round(optBox!.x + optBox!.width / 2),
          y: Math.round(optBox!.y + optBox!.height / 2),
          id: 2,
        },
      ],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText("Forest green");
  });

  test("Checkbox and RadioGroup sync checked states and keyboard navigation", async ({ page }) => {
    const checkPreview = await loadReference(page, "Checkbox");
    const checkbox = checkPreview.getByRole("checkbox", { name: "Keep original photos" });
    await expect(checkbox).toHaveAttribute("aria-checked", "false");
    await checkbox.click();
    await expect(checkbox).toHaveAttribute("aria-checked", "true");

    const radioPreview = await loadReference(page, "RadioGroup");
    const privateRadio = radioPreview.getByRole("radio", { name: "Private" });
    const sharedRadio = radioPreview.getByRole("radio", { name: "Shared with family" });
    await expect(privateRadio).toHaveAttribute("aria-checked", "true");
    await privateRadio.press("ArrowDown");
    await expect(sharedRadio).toHaveAttribute("aria-checked", "true");
    await expect(radioPreview.getByRole("status")).toHaveText("Shared with family");
  });

  test("Chip, NumberField, and SliderRow enforce bounds and multi-select", async ({ page }) => {
    const chipPreview = await loadReference(page, "Chip");
    const recentChip = chipPreview.getByRole("button", { name: "Recent" });
    await expect(recentChip).toHaveAttribute("aria-pressed", "false");
    await recentChip.click();
    await expect(recentChip).toHaveAttribute("aria-pressed", "true");
    await expect(chipPreview.getByRole("status")).toHaveText("Selected: 2");

    // Stepper merged into NumberField: same bounds clamping, step 50, min 0, max 10000.
    const numberPreview = await loadReference(page, "NumberField");
    const decrease = numberPreview.getByRole("button", { name: /Decrease/i });
    const increase = numberPreview.getByRole("button", { name: /Increase/i });
    const input = numberPreview.getByRole("spinbutton");
    const status = numberPreview.getByRole("status");
    await input.fill("0");
    await expect(decrease).toBeDisabled();
    await expect(status).toHaveText("0");
    await increase.click();
    await expect(status).toHaveText("50");
    await input.fill("10000");
    await expect(increase).toBeDisabled();
    await expect(status).toHaveText("10000");

    const sliderPreview = await loadReference(page, "SliderRow");
    const slider = sliderPreview.getByRole("slider");
    await slider.fill("100");
    await expect(sliderPreview.getByText("100%")).toBeVisible();
  });

  test("AccentSwitcher personalizes a theme color and prompts keep vs regenerate next time", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("gallery.locale", "en");
    });
    await page.goto("/");

    const accentTrigger = page.getByRole("combobox", { name: "Accent color" });
    await expect(accentTrigger).toBeVisible();

    // First click opens the 4-question builder directly.
    await accentTrigger.click();
    await page.getByRole("option", { name: "Personalized" }).click();
    const builderDialog = page.getByRole("dialog", { name: "Personalize theme color" });
    await expect(builderDialog).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // Step 1 shows only the first question; choosing an option auto-advances to the next step.
    await expect(builderDialog.getByText("Step 1 of 5")).toBeVisible();
    await expect(builderDialog.getByRole("radio", { name: "Vivid" })).toHaveCount(0);
    await builderDialog.getByRole("radio", { name: "Forest" }).click();

    await expect(builderDialog.getByText("Step 2 of 5")).toBeVisible();
    await builderDialog.getByRole("radio", { name: "Vivid" }).click();

    await expect(builderDialog.getByText("Step 3 of 5")).toBeVisible();
    await builderDialog.getByRole("radio", { name: "Cool" }).click();

    await expect(builderDialog.getByText("Step 4 of 5")).toBeVisible();
    await builderDialog.getByRole("radio", { name: "Bold & expressive" }).click();

    await expect(builderDialog.getByText("Step 5 of 5")).toBeVisible();
    await expect(builderDialog.getByText("Generated palette")).toBeVisible();
    await builderDialog.getByRole("button", { name: "Apply color" }).click();
    await expect(builderDialog).toBeHidden();

    const firstAccent = await page.evaluate(() => ({
      attr: document.documentElement.getAttribute("data-accent"),
      hex: document.documentElement.style.getPropertyValue("--accent"),
    }));
    expect(firstAccent.attr).toBe("custom");
    expect(firstAccent.hex).toMatch(/^#[0-9a-f]{6}$/);

    // Switch to a preset, then click Personalized again to see Use current vs Regenerate prompt.
    await accentTrigger.click();
    await page.getByRole("option", { name: "Serenity" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-accent", "serenity");

    await accentTrigger.click();
    await page.getByRole("option", { name: "Personalized" }).click();
    const existingDialog = page.getByRole("dialog", { name: "Your personalized color" });
    await expect(existingDialog).toBeVisible();
    await existingDialog.getByRole("button", { name: "Use current color" }).click();
    await expect(existingDialog).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("data-accent", "custom");

    // Re-open Personalized and regenerate a different color.
    await accentTrigger.click();
    await page.getByRole("option", { name: "Personalized" }).click();
    await existingDialog.getByRole("button", { name: "Generate new color" }).click();
    const regenDialog = page.getByRole("dialog", { name: "Personalize theme color" });
    await regenDialog.getByRole("radio", { name: "Dawn" }).click();
    await expect(regenDialog.getByText("Step 2 of 5")).toBeVisible();
    await regenDialog.getByRole("button", { name: "Next" }).click();
    await regenDialog.getByRole("button", { name: "Next" }).click();
    await regenDialog.getByRole("button", { name: "Generate color" }).click();
    await regenDialog.getByRole("button", { name: "Apply color" }).click();
    await expect(regenDialog).toBeHidden();

    const regeneratedHex = await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--accent"),
    );
    expect(regeneratedHex).not.toBe(firstAccent.hex);
  });
});
