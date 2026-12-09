import { expect, test } from "@playwright/test";
import { expectPreviewScreenshot, loadReference } from "./helpers";

test.describe("Reference navigation & feedback", () => {
  test("TabBar switches tabs and supports keyboard arrow navigation", async ({ page }) => {
    const preview = await loadReference(page, "TabBar");
    const shared = preview.getByRole("tab", { name: "Shared" });
    const archive = preview.getByRole("tab", { name: "Archive" });

    await shared.click();
    await expect(shared).toHaveAttribute("aria-selected", "true");
    await expect(preview.getByRole("status")).toHaveText("Shared");

    await shared.press("ArrowRight");
    await expect(archive).toHaveAttribute("aria-selected", "true");
    await expect(preview.getByRole("status")).toHaveText("Archive");
  });

  test("List selects rows and Disclosure toggles expanded details", async ({ page }) => {
    const listPreview = await loadReference(page, "List");
    const travelRow = listPreview.getByRole("button", { name: /Travel album/ });
    const familyRow = listPreview.getByRole("button", { name: /Family album/ });

    await expect(travelRow).toHaveAttribute("aria-expanded", "false");
    await travelRow.click();
    await expect(travelRow).toHaveAttribute("aria-expanded", "true");
    await familyRow.click();
    await expect(familyRow).toHaveAttribute("aria-current", "true");
    await expect(listPreview.getByRole("status")).toHaveText("Selected: family");

    const disclosurePreview = await loadReference(page, "Disclosure");
    const trigger = disclosurePreview.getByRole("button", { name: /Library details/ });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  test("Banner switches tones, dismisses/restores, and matches danger visual @visual", async ({
    page,
  }) => {
    const preview = await loadReference(page, "Banner");
    await preview.getByRole("tab", { name: "Danger" }).click();

    const alertBanner = preview.getByRole("alert");
    await expect(alertBanner).toContainText("Failed to sync 2 photos");
    await expectPreviewScreenshot(page, alertBanner, "reference-banner-danger.png");

    await alertBanner.getByRole("button", { name: "Dismiss" }).click();
    await expect(alertBanner).toHaveCount(0);
    await preview.getByRole("button", { name: "Restore banner" }).click();
    await expect(preview.getByRole("alert")).toBeVisible();
  });

  test("Toast opens and reverses via Undo action", async ({ page }) => {
    const preview = await loadReference(page, "Toast");
    await preview.getByRole("button", { name: "Show success toast" }).click();

    const toast = page.getByRole("status").filter({ hasText: "Album uploaded" });
    await expect(toast).toBeVisible();

    const viewport = page.viewportSize()!;
    const box = await toast.boundingBox();
    expect(box).not.toBeNull();
    // Pinned near the top of the viewport on both mobile and desktop,
    // and anchored to the top-right corner on desktop (>= 768px).
    expect(box!.y).toBeLessThan(viewport.height / 3);
    if (viewport.width >= 768) {
      expect(box!.x).toBeGreaterThan(viewport.width / 2);
    }

    await toast.getByRole("button", { name: "Undo" }).click();
    await expect(toast).toHaveCount(0);
    await expect(preview.getByRole("status")).toHaveText("Upload undone");
  });

  test("DockNavigation pill slides during drag, toggles collapse, and matches visual @visual", async ({
    page,
  }) => {
    const preview = await loadReference(page, "DockNavigation");
    const dockBar = page.getByRole("toolbar", { name: "Library sections" });
    await expect(dockBar).toBeVisible();

    await expectPreviewScreenshot(page, dockBar, "reference-dock.png");

    const activeBtn = dockBar.locator('[data-active="true"]');
    const activeBox = await activeBtn.boundingBox();
    expect(activeBox).not.toBeNull();

    const buttons = dockBar.locator('[data-ui="dock"] button');
    const count = await buttons.count();
    let targetIndex = -1;
    let targetBox: NonNullable<typeof activeBox> | null = null;
    for (let i = 0; i < count; i += 1) {
      const candidate = buttons.nth(i);
      if ((await candidate.getAttribute("data-active")) === "true") continue;
      const box = await candidate.boundingBox();
      if (box && Math.abs(box.y - activeBox!.y) < 4) {
        targetIndex = i;
        targetBox = box;
        break;
      }
    }
    expect(targetIndex).toBeGreaterThanOrEqual(0);
    expect(targetBox).not.toBeNull();
    const targetName = (await buttons.nth(targetIndex).textContent())?.trim() ?? "";

    const startX = activeBox!.x + activeBox!.width / 2;
    const startY = activeBox!.y + activeBox!.height / 2;
    const endX = targetBox!.x + targetBox!.width / 2;
    const endY = targetBox!.y + targetBox!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 14 });

    const shiftTx = await dockBar.locator('[data-ui="dock__thumb-shift"]').evaluate((el) => {
      const t = getComputedStyle(el).transform;
      return t === "none" ? 0 : Math.abs(new DOMMatrix(t).e);
    });
    expect(shiftTx).toBeGreaterThan(5);

    // The bar deforms like a Deformable surface: a transform plus a press bloom.
    // The pill keeps sliding through the same gesture.
    const surfaceTransform = () => dockBar.evaluate((el) => getComputedStyle(el).transform);
    await expect.poll(surfaceTransform).not.toBe("none");
    await expect(dockBar.locator('[class*="ui-glow"]')).toHaveCount(1);
    await expect
      .poll(() =>
        dockBar.locator('[data-ui="dock__thumb"]').evaluate((el) => getComputedStyle(el).transform),
      )
      .toBe("none");

    await page.mouse.up();
    await expect.poll(surfaceTransform).toBe("none");
    await expect(dockBar.getByRole("button", { name: targetName })).toHaveAttribute(
      "data-active",
      "true",
    );
    await expect(preview.getByRole("status")).toHaveText(`Selected: ${targetName}`);

    await dockBar.getByRole("button", { name: "Collapse dock" }).click();
    await expect(dockBar.getByRole("button", { name: "Expand dock" })).toBeVisible();
    await dockBar.getByRole("button", { name: "Expand dock" }).click();
    // Let the collapse/expand morph settle before measuring slots again.
    await page.waitForTimeout(400);

    // A press anywhere on the bar grabs the pill at the finger first, so a drag
    // can start on another item instead of only on the active pill.
    const dockButtons = dockBar.locator('[data-ui="dock"] button');
    const firstItem = await dockButtons.first().boundingBox();
    const lastItem = await dockButtons.last().boundingBox();
    expect(firstItem).not.toBeNull();
    expect(lastItem).not.toBeNull();
    const grabY = lastItem!.y + lastItem!.height - 6;
    await page.mouse.move(lastItem!.x + lastItem!.width / 2, grabY);
    await page.mouse.down();
    await page.mouse.move(firstItem!.x + firstItem!.width / 2, grabY, { steps: 10 });
    await page.mouse.up();
    await expect(dockButtons.first()).toHaveAttribute("data-active", "true");
    await expect.poll(surfaceTransform).toBe("none");

    // Vertical drags deform the bar too, exactly like the sync chip's
    // `Deformable` (rubber-band on y, paired x squash).
    const activeItem = await dockButtons.first().boundingBox();
    expect(activeItem).not.toBeNull();
    await page.mouse.move(
      activeItem!.x + activeItem!.width / 2,
      activeItem!.y + activeItem!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(activeItem!.x + activeItem!.width / 2, activeItem!.y - 40, { steps: 6 });
    const vertical = await dockBar.evaluate((el) => {
      const matrix = new DOMMatrix(getComputedStyle(el).transform);
      return { y: Math.abs(matrix.f), scaleY: matrix.d };
    });
    expect(vertical.y).toBeGreaterThan(0.05);
    expect(vertical.scaleY).toBeGreaterThan(1.001);
    await page.mouse.up();
    await expect.poll(surfaceTransform).toBe("none");
  });
});
