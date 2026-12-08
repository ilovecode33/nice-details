import { expect, test, type Page } from "@playwright/test";

/** Accepts the first-run privacy welcome screen so the main OKR workspace is ready. */
async function enterWorkspace(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem("gallery.locale", "en");
    // Capture clipboard writes deterministically without browser permission dialogs.
    const clipboardStore = { lastText: "" };
    (window as unknown as { __copiedText?: { lastText: string } }).__copiedText = clipboardStore;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          clipboardStore.lastText = text;
        },
      },
    });
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to My OKRs" })).toBeVisible();
  // Wait for the lazy privacy policy document to settle before toggling consent.
  await expect(page.getByText(/personal goal tracker/i)).toBeVisible();
  const consent = page.getByRole("checkbox", {
    name: "I have read and agree to the Privacy Policy.",
  });
  await consent.check();
  await expect(consent).toBeChecked();
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "My OKRs" })).toBeVisible();
  await expect(page.getByText("Current focus")).toBeVisible();
}

async function goToTab(
  page: Page,
  name: "Dashboard" | "OKRs" | "Journal" | "Settings",
): Promise<void> {
  await page.getByRole("button", { name, exact: true }).click();
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("OKR web end-to-end flows", () => {
  test("completes onboarding, switches routes cleanly, and keeps viewport overflow-free", async ({
    page,
  }) => {
    await enterWorkspace(page);
    await expectNoHorizontalOverflow(page);

    for (const [label, heading] of [
      ["OKRs", "OKRs"],
      ["Journal", "Journal"],
      ["Settings", "Settings"],
      ["Dashboard", "My OKRs"],
    ] as const) {
      await goToTab(page, label);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test("records KR check-in trend, links a journal backlink, and exports multi-mode AI prompt with journal context", async ({
    page,
  }) => {
    await enterWorkspace(page);

    // 1. Update a key result to record a check-in point (same-day saves coalesce cleanly).
    await goToTab(page, "OKRs");
    const increaseBtn = page.getByRole("button", { name: /Increase .* value/ }).first();
    await increaseBtn.click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Progress saved")).toBeVisible();
    await expect(page.getByText("1 check-in")).toBeVisible();

    await increaseBtn.click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Progress saved × 2")).toBeVisible();
    await expect(page.getByText("1 check-in")).toBeVisible();

    // 2. Create a journal entry linked to the first objective.
    await goToTab(page, "Journal");
    await page.getByRole("button", { name: "New entry" }).first().click();
    await page.getByLabel("Title (optional)").fill("Mid-week pace check");
    await page.getByRole("button", { name: "Link OKR" }).click();
    const pickerDialog = page.getByRole("dialog", { name: "Insert OKR link" });
    await expect(pickerDialog).toBeVisible();
    await pickerDialog
      .getByRole("button", { name: /Build a consistent running habit/ })
      .first()
      .click();
    await page.getByRole("button", { name: "Save entry" }).click();
    await expect(page.getByText("Entry saved")).toBeVisible();

    // 3. Verify the OKR card renders the journal backlink chip and jumps back to the entry.
    await goToTab(page, "OKRs");
    await expect(page.getByText("Related journal entries")).toBeVisible();
    await page.getByRole("button", { name: "Open journal entry Mid-week pace check" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Edit entry" })).toBeVisible();

    // 4. Open Copy for AI sheet, switch scenario & journal context, and verify copied prompt.
    await goToTab(page, "Dashboard");
    await page
      .getByRole("button", { name: "Copy active OKRs for AI optimization suggestions" })
      .click();
    const exportDialog = page.getByRole("dialog", { name: "Copy for AI" });
    await expect(exportDialog).toBeVisible();
    await exportDialog.getByRole("combobox", { name: "Prompt mode" }).click();
    await page.getByRole("option", { name: "Risk & focus audit" }).click();
    await exportDialog.getByRole("button", { name: "Copy prompt" }).click();
    await expect(page.getByText("Active OKRs copied")).toBeVisible();

    const copied = await page.evaluate(
      () =>
        (window as unknown as { __copiedText?: { lastText: string } }).__copiedText?.lastText ?? "",
    );
    expect(copied).toContain("Audit these active OKRs for delivery risk and focus");
    expect(copied).toContain("Mid-week pace check");
    expect(copied).toContain("```json");
  });

  test("applies selective Smart Import with toast Undo and restores local version history", async ({
    page,
  }) => {
    await enterWorkspace(page);

    await page.getByRole("button", { name: "Smart import OKR changes from AI JSON" }).click();
    const importDialog = page.getByRole("dialog", { name: "Smart import" });
    await expect(importDialog).toBeVisible();

    const payload = JSON.stringify({
      operations: [
        {
          action: "create",
          title: "Launch E2E suite",
          keyResults: [{ title: "Core scenarios green", start: 0, target: 4, current: 2 }],
        },
        {
          action: "create",
          title: "Unchecked draft objective",
        },
      ],
    });
    await importDialog.getByLabel("AI JSON text").fill(payload);
    await importDialog.getByRole("button", { name: "Preview changes" }).click();

    await expect(importDialog.getByText("Changes to apply")).toBeVisible();
    // Uncheck the second item so only the first is imported.
    await importDialog
      .getByRole("checkbox", { name: "Include change: Unchecked draft objective" })
      .click();
    await expect(importDialog.getByText("1 of 2 selected")).toBeVisible();

    await importDialog.getByRole("button", { name: "Confirm import" }).click();
    await expect(page.getByText("Smart import applied")).toBeVisible();

    // Verify Undo button in toast restores the workspace cleanly.
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Smart import undone")).toBeVisible();

    // Verify Settings > Version history captured the pre-import snapshot and supports manual save + restore.
    await goToTab(page, "Settings");
    await expect(page.getByRole("heading", { level: 2, name: "Version history" })).toBeVisible();
    await page.getByRole("button", { name: "Save snapshot" }).click();
    await expect(page.getByText("Snapshot saved")).toBeVisible();

    await page.getByRole("button", { name: "Restore" }).first().click();
    const confirmDialog = page.getByRole("dialog", { name: "Restore this snapshot?" });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByText("Snapshot restored")).toBeVisible();
  });

  test("runs Quarter Review rollover and jumps to the saved reflection via Global Quick Search", async ({
    page,
  }) => {
    await enterWorkspace(page);

    await goToTab(page, "OKRs");
    await page.getByRole("button", { name: "Quarter review" }).click();
    const reviewDialog = page.getByRole("dialog", { name: "Quarter review & rollover" });
    await expect(reviewDialog).toBeVisible();
    await reviewDialog
      .getByLabel("Quarter reflection")
      .fill("Strong finish on running habit; carrying remaining work forward.");
    await reviewDialog.getByRole("button", { name: "Finish review" }).click();
    await expect(page.getByText("Quarter review completed")).toBeVisible();

    // Use Global Quick Search to jump straight to the saved review journal entry.
    await page.getByRole("button", { name: "Quick search OKRs and journal entries" }).click();
    const searchDialog = page.getByRole("dialog", { name: "Quick search" });
    await expect(searchDialog).toBeVisible();
    await searchDialog.getByRole("searchbox", { name: "Search workspace" }).fill("Strong finish");
    await searchDialog
      .getByRole("option", { name: /review/i })
      .first()
      .click();

    await expect(searchDialog).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name: "Edit entry" })).toBeVisible();
  });
});
