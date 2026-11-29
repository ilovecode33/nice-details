import { expect, type Locator, type Page } from '@playwright/test';

/** Opens the standalone ComponentReference route for `name` and waits for its live preview. */
export async function loadReference(page: Page, name: string): Promise<Locator> {
  await page.goto(`/reference/${encodeURIComponent(name)}`);
  await page.evaluate(() => document.fonts.ready);
  const preview = page.getByTestId('reference-preview');
  await expect(preview).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return preview;
}

/** Forces light or dark appearance before navigation via the persisted theme storage key. */
export async function setReferenceTheme(page: Page, mode: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((theme) => {
    window.localStorage.setItem('gallery.theme', theme);
  }, mode);
}

/** Scrolls `target` into view and captures a tight component-level screenshot. */
export async function expectPreviewScreenshot(
  page: Page,
  target: Locator,
  name: string,
): Promise<void> {
  await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.evaluate(() => document.fonts.ready);
  await expect(target).toHaveScreenshot(name, { animations: 'disabled' });
}
