import { expect, type Locator, type Page } from '@playwright/test';

/** Opens ui-landing, waits for fonts, and triggers the lazy Component details mount. */
export async function loadDetails(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.getElementById('details')?.scrollIntoView({ behavior: 'instant' });
  });
  await expect(page.locator('#group-button')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Switches the page appearance via ThemeSwitcher. */
export async function setTheme(
  page: Page,
  mode: 'Light' | 'Dark' | 'Follow system',
): Promise<void> {
  const group = page.getByRole('group', { name: 'Appearance' });
  const option = group.getByRole('button', { name: mode });
  await option.click();
  await expect(option).toHaveAttribute('aria-pressed', 'true');
}

/** Scrolls `target` cleanly into view before capturing a component visual baseline. */
export async function expectCardScreenshot(
  page: Page,
  target: Locator,
  name: string,
): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  await expect(target).toHaveScreenshot(name, { animations: 'disabled' });
}
