import { expect, test } from "@playwright/test";
import { expectPreviewScreenshot, loadReference, setReferenceTheme } from "./helpers";

test.describe("Reference primitives & forms", () => {
  test("Button renders variants, updates action status, and respects disabled", async ({
    page,
  }) => {
    const preview = await loadReference(page, "Button");
    const disabled = preview.getByRole("button", { name: "Disabled" });
    await expect(disabled).toBeDisabled();

    await preview.getByRole("button", { name: "Primary action" }).click();
    await expect(preview.getByRole("status")).toHaveText("Last action: Primary action");

    await preview.getByRole("button", { name: "Compact" }).click();
    await expect(preview.getByRole("status")).toHaveText("Last action: Compact");
  });

  test("Button visual baseline in light and dark themes @visual", async ({ page }) => {
    const preview = await loadReference(page, "Button");
    await expectPreviewScreenshot(page, preview, "reference-button-light.png");

    await setReferenceTheme(page, "dark");
    const darkPreview = await loadReference(page, "Button");
    await expectPreviewScreenshot(page, darkPreview, "reference-button-dark.png");
  });

  test("Button deforms while dragged and snaps back without firing click", async ({ page }) => {
    const preview = await loadReference(page, "Button");
    const primary = preview.getByRole("button", { name: "Primary action" });

    await primary.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const box = await primary.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 120, startY, { steps: 12 });

    const dragTransform = await primary.evaluate((el) => {
      const computed = getComputedStyle(el).transform;
      return {
        inline: el.style.transform,
        tx: computed === "none" ? 0 : new DOMMatrix(computed).e,
      };
    });
    expect(dragTransform.inline).toContain("translate3d(");
    expect(dragTransform.inline).toContain("scale(");
    expect(dragTransform.tx).toBeGreaterThan(0.9);

    await page.mouse.up();

    await expect(preview.getByRole("status")).toHaveCount(0);
    await expect
      .poll(() =>
        primary.evaluate((el) => {
          const t = getComputedStyle(el).transform;
          return t === "none" ? 0 : Math.abs(new DOMMatrix(t).e);
        }),
      )
      .toBeLessThan(0.5);
  });

  test("Button meets 44pt target size and avoids horizontal overflow on mobile", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "Mobile layout check targets mobile project");
    const preview = await loadReference(page, "Button");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const primaryBox = await preview.getByRole("button", { name: "Primary action" }).boundingBox();
    const compactBox = await preview.getByRole("button", { name: "Compact" }).boundingBox();
    expect(primaryBox).not.toBeNull();
    expect(compactBox).not.toBeNull();
    expect(primaryBox!.height).toBeGreaterThanOrEqual(44);
    expect(compactBox!.height).toBeLessThan(primaryBox!.height);
  });

  test("TextInput and TextArea reflect typed values", async ({ page }) => {
    const inputPreview = await loadReference(page, "TextInput");
    const textbox = inputPreview.getByRole("textbox", { name: /Album name/ });
    await textbox.fill("Autumn Kyoto");
    await expect(inputPreview.getByRole("status")).toHaveText("Autumn Kyoto");

    const areaPreview = await loadReference(page, "TextArea");
    const textarea = areaPreview.getByRole("textbox", { name: /Notes/ });
    await textarea.fill("Bring tripod and extra batteries.");
    await expect(areaPreview.getByRole("status")).toHaveText("Bring tripod and extra batteries.");
  });

  test("FormField validation error state and tight snapshot @visual", async ({ page }) => {
    const preview = await loadReference(page, "FormField");
    const input = preview.getByRole("textbox", { name: /Album name/ });

    await expect(input).not.toHaveAttribute("aria-invalid", "true");
    await preview.getByRole("button", { name: "Toggle validation error" }).click();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(preview.getByText("Please enter an album name first")).toBeVisible();

    await expectPreviewScreenshot(page, preview, "reference-formfield-error.png");

    await input.fill("Mountain hike");
    await expect(preview.getByText("Please enter an album name first")).toHaveCount(0);
    await expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  test("FormField renders multiple validation errors and clears each rule live", async ({
    page,
  }) => {
    const preview = await loadReference(page, "FormField");
    const input = preview.getByRole("textbox", { name: /Album name/ });

    await preview.getByRole("button", { name: "Multiple errors" }).click();
    await expect(input).toHaveAttribute("aria-invalid", "true");

    const alert = preview.getByRole("alert");
    await expect(alert.getByRole("listitem")).toHaveCount(2);
    await expect(alert).toContainText("Must be at least 4 characters");
    await expect(alert).toContainText("Use letters, numbers, or spaces only");

    // Satisfy length rule first — only the invalid-character rule remains.
    await input.fill("Summer!");
    await expect(alert).not.toContainText("Must be at least 4 characters");
    await expect(alert).toContainText("Use letters, numbers, or spaces only");

    // Satisfy both rules — alert disappears and field becomes valid.
    await input.fill("Summer trip");
    await expect(preview.getByRole("alert")).toHaveCount(0);
    await expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  test("DatePicker opens a themed calendar and updates the selected date", async ({ page }) => {
    const preview = await loadReference(page, "DatePicker");
    const trigger = preview.getByRole("button", { name: /Start date/ });
    await expect(trigger).toContainText("Aug 18, 2026");

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Start date" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /August 24, 2026/ }).click();

    await expect(dialog).toHaveCount(0);
    await expect(preview.getByRole("status")).toHaveText("2026-08-24");
  });

  test("Reference routes support direct navigation, legacy redirect, and back to gallery", async ({
    page,
  }) => {
    await page.goto("/reference");
    await expect(page).toHaveURL(/\/reference\/TextInput$/);
    await expect(page.getByRole("heading", { level: 2, name: "TextInput" })).toBeVisible();

    await page.goto("/?reference=Switch");
    await expect(page).toHaveURL(/\/reference\/Switch$/);
    await expect(page.getByRole("heading", { level: 2, name: "Switch" })).toBeVisible();

    await page.getByRole("button", { name: "Back to gallery" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "@ilovecode33/ui" })).toBeVisible();
  });

  test("Roadmap route renders T0/T1/T2 Markdown tiers and links to component references", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("ui-landing.locale", "en");
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Roadmap" }).click();
    await expect(page).toHaveURL(/\/roadmap$/);
    await expect(page.getByRole("heading", { level: 1, name: "Component Roadmap" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /T0 —/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /T1/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /T2/ })).toBeVisible();
    await expect(page.locator('[data-md-mermaid="flowchart"]')).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // Clicking the T0 link navigates to the dedicated /roadmap/t0 showcase route.
    await page.getByRole("link", { name: /T0 Live Showcase/ }).click();
    await expect(page).toHaveURL(/\/roadmap\/t0$/);
    await expect(page.getByRole("heading", { level: 1, name: "T0 Live Showcase" })).toBeVisible();
    const showcaseGrid = page.getByTestId("roadmap-t0-showcase");
    await expect(showcaseGrid).toBeVisible();
    await expect(showcaseGrid.getByRole("heading", { name: "Button" })).toBeVisible();
    await expect(showcaseGrid.getByRole("heading", { name: "NumberField" })).toBeVisible();
    await expect(showcaseGrid.getByRole("heading", { name: "DatePicker" })).toBeVisible();
    await expect(showcaseGrid.getByRole("heading", { name: "SearchBar" })).toBeVisible();

    const showcaseOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(showcaseOverflow).toBeLessThanOrEqual(1);

    const t0Breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(t0Breadcrumb.getByRole("link", { name: "Gallery" })).toBeVisible();
    await expect(t0Breadcrumb.getByRole("link", { name: "Roadmap" })).toBeVisible();
    await expect(t0Breadcrumb.getByText("T0 Showcase")).toHaveAttribute("aria-current", "page");

    // Category filter narrows the showcase grid and restores all cards.
    await page.getByRole("button", { name: "Overlays" }).click();
    await expect(showcaseGrid.getByRole("heading", { name: "Sheet" })).toBeVisible();
    await expect(showcaseGrid.getByRole("heading", { name: "Button" })).toHaveCount(0);
    await page.getByRole("button", { name: "All" }).click();
    await expect(showcaseGrid.getByRole("heading", { name: "Button" })).toBeVisible();

    // Opening a card's API reference preserves the T0 Showcase origin in breadcrumb & back action.
    await showcaseGrid.getByRole("button", { name: "API" }).first().click();
    await expect(page).toHaveURL(/\/reference\/Button$/);
    const refFromT0Breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(refFromT0Breadcrumb.getByRole("link", { name: "T0 Showcase" })).toBeVisible();
    await page.getByRole("button", { name: "Back to T0 showcase" }).click();
    await expect(page).toHaveURL(/\/roadmap\/t0$/);

    await page.getByRole("button", { name: "Back to roadmap" }).click();
    await expect(page).toHaveURL(/\/roadmap$/);

    // Clicking a component link inside the md-render output navigates to its API reference
    // with contextual Back to roadmap and a Gallery > Roadmap > Watermark breadcrumb trail.
    // Roadmap sections link to the same component more than once (tiers + feature matrix).
    await page.getByRole("link", { name: "Watermark" }).first().click();
    await expect(page).toHaveURL(/\/reference\/Watermark$/);
    await expect(page.getByRole("heading", { level: 2, name: "Watermark" })).toBeVisible();

    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toBeVisible();
    await expect(breadcrumb.getByRole("link", { name: "Gallery" })).toBeVisible();
    await expect(breadcrumb.getByRole("link", { name: "Roadmap" })).toBeVisible();
    await expect(breadcrumb.getByText("Watermark")).toHaveAttribute("aria-current", "page");

    // Switching component in the reference sidebar preserves the Roadmap return origin
    // and renders UIFoundation's themed Mermaid composition preview.
    await page.getByRole("button", { name: /^UIFoundation/ }).click();
    await expect(page).toHaveURL(/\/reference\/UIFoundation$/);
    await expect(breadcrumb.getByText("UIFoundation")).toHaveAttribute("aria-current", "page");
    const uiFoundationDiagram = page
      .getByTestId("reference-preview")
      .locator('[data-md-mermaid="flowchart"] svg');
    await expect(uiFoundationDiagram).toBeVisible();
    await expect(uiFoundationDiagram.locator('[data-md-mermaid-node="Entry"]')).toBeVisible();

    // Contextual back returns directly to Roadmap.
    await page.getByRole("button", { name: "Back to roadmap" }).click();
    await expect(page).toHaveURL(/\/roadmap$/);
    await expect(page.getByRole("heading", { level: 1, name: "Component Roadmap" })).toBeVisible();

    // Breadcrumb on Roadmap returns directly to Gallery.
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Gallery" })
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "@ilovecode33/ui" })).toBeVisible();
  });

  test("Breadcrumb reference renders live preview and interactive ancestor trail", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("ui-landing.locale", "en");
    });
    await page.goto("/reference/Breadcrumb");
    await expect(page.getByRole("heading", { level: 2, name: "Breadcrumb" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Back to gallery" })).toBeVisible();

    const preview = page.getByTestId("reference-preview");
    const trail = preview.getByRole("navigation", { name: "Library path" });
    await expect(trail).toBeVisible();
    await expect(trail.getByText("Travel album")).toHaveAttribute("aria-current", "page");

    await trail.getByRole("button", { name: "Library" }).click();
    await expect(preview.getByRole("status")).toHaveText("Library");
  });

  test("ThemeProvider reference switches global corner radius across sharp, default, and rounded tiers", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("ui-landing.locale", "en");
      window.localStorage.removeItem("gallery.radius");
    });
    await page.goto("/reference/ThemeProvider");
    await expect(page.getByRole("heading", { level: 2, name: "ThemeProvider" })).toBeVisible();

    const preview = page.getByTestId("reference-preview");
    await expect(page.locator("html")).toHaveAttribute("data-radius", "default");

    const themeGroup = preview.getByRole("group", { name: "Appearance" });
    const themeBox = await themeGroup.boundingBox();
    expect(themeBox?.width ?? 999).toBeLessThan(180);

    await preview.getByRole("tab", { name: "Sharp" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-radius", "sharp");
    const sharpState = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const rootRadius = rootStyle.getPropertyValue("--radius").trim();
      const pillRadius = rootStyle.getPropertyValue("--radius-pill").trim();
      const themeThumb = document.querySelector('[data-ui="theme__thumb-shift"]');
      const segThumb = document.querySelector('[data-ui="segmented__thumb-shift"]');
      return {
        rootRadius,
        pillRadius,
        themeThumbRadius: themeThumb ? getComputedStyle(themeThumb).borderRadius : null,
        segThumbRadius: segThumb ? getComputedStyle(segThumb).borderRadius : null,
      };
    });
    expect(sharpState.rootRadius).toBe("0px");
    expect(sharpState.pillRadius).toBe("0px");
    expect(sharpState.themeThumbRadius).toBe("0px");
    if (sharpState.segThumbRadius !== null) {
      expect(sharpState.segThumbRadius).toBe("0px");
    }

    await preview.getByRole("tab", { name: "Rounded" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-radius", "rounded");
    const roundedRadius = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--radius").trim(),
    );
    expect(roundedRadius).toBe("22px");

    await preview.getByRole("tab", { name: "Default" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-radius", "default");
  });
});
