import { expect, test } from '@playwright/test';
import { expectCardScreenshot, loadDetails, setTheme } from './helpers';

test.describe('Button, layout, theme, and mobile geometry', () => {
  test('Button states: variants, disabled, and click action readout', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-button');

    const disabledBtn = group.getByRole('button', { name: 'Disabled' });
    await expect(disabledBtn).toBeDisabled();

    await group.getByRole('button', { name: 'Primary action' }).click();
    await expect(group.getByText('Last action: Primary action')).toBeVisible();

    await group.getByRole('button', { name: 'Compact' }).click();
    await expect(group.getByText('Last action: Compact')).toBeVisible();
  });

  test('ThemeSwitcher and AccentSwitcher update active state and document theme', async ({ page }) => {
    await loadDetails(page);

    await setTheme(page, 'Dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await setTheme(page, 'Light');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('combobox', { name: 'Accent color' }).click();
    await page.getByRole('listbox', { name: 'Accent color' }).getByRole('option', { name: 'Serenity' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'serenity');
  });

  test('375px layout has no horizontal overflow and interactive targets stay >= 44px', async ({
    page,
    viewport,
  }) => {
    test.skip((viewport?.width ?? 1280) > 400, '375px phone layout audit');
    await loadDetails(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // Sample primary interactive controls across groups for 44pt target minimum.
    const sampleButtons = [
      page.locator('#group-button').getByRole('button', { name: 'Primary action' }),
      page.locator('#group-selection').getByRole('switch'),
      page.locator('#group-selection').getByRole('checkbox'),
      page.locator('#group-forms').getByRole('button', { name: 'Create album' }),
    ];
    for (const control of sampleButtons) {
      await control.scrollIntoViewIfNeeded();
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(Math.max(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('visual baseline @visual: Button and Display in light and dark themes', async ({ page }) => {
    await loadDetails(page);

    await setTheme(page, 'Light');
    await expectCardScreenshot(page, page.locator('#group-button'), 'group-button-light.png');
    await expectCardScreenshot(page, page.locator('#group-display'), 'group-display-light.png');

    await setTheme(page, 'Dark');
    await expectCardScreenshot(page, page.locator('#group-button'), 'group-button-dark.png');
    await expectCardScreenshot(page, page.locator('#group-display'), 'group-display-dark.png');
  });
});
