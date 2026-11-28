import { expect, test } from '@playwright/test';
import { expectCardScreenshot, loadDetails } from './helpers';

test.describe('Media and Floating Dock states', () => {
  test('Media: PhotoGrid selection mode + Clear, PhotoViewer open/step/close, Carousel next/prev', async ({
    page,
  }) => {
    await loadDetails(page);
    const group = page.locator('#group-media');

    // PhotoGrid selection mode
    await group.getByRole('button', { name: 'Select photos' }).click();
    const cells = group.getByRole('list', { name: 'Photo grid' }).getByRole('button');
    await cells.nth(0).click();
    await cells.nth(1).click();
    await expect(group.getByTestId('selection-count')).toContainText('Selected: 2');

    await group.getByRole('button', { name: 'Clear selection' }).click();
    await expect(group.getByTestId('selection-count')).toContainText('Selected: 0');
    await group.getByRole('button', { name: 'Done' }).click();

    // PhotoViewer open -> navigate -> Escape close
    await cells.nth(0).click();
    const viewer = page.getByRole('dialog', { name: 'Photo viewer' });
    await expect(viewer).toBeVisible();
    await expect(viewer).toContainText('1 / 6');
    await viewer.getByRole('button', { name: 'Next photo' }).click();
    await expect(viewer).toContainText('2 / 6');
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();

    // Carousel slide bounds
    const carousel = group.locator('.ui-carousel');
    const track = carousel.locator('[tabindex="0"]');
    const prevSlide = carousel.getByRole('button', { name: 'Previous slide' });
    const nextSlide = carousel.getByRole('button', { name: 'Next slide' });
    await expect(prevSlide).toBeDisabled();
    await nextSlide.click();
    await expect
      .poll(() =>
        track.evaluate((el) => Math.round(el.scrollLeft / (el.clientWidth || 1))),
      )
      .toBe(1);
    await expect(prevSlide).toBeEnabled();
    await nextSlide.click();
    await expect(nextSlide).toBeDisabled();
  });

  test('Floating DockNavigation toggles between expanded and collapsed states', async ({ page }) => {
    await loadDetails(page);
    await page.locator('#group-floating').scrollIntoViewIfNeeded();
    const dockBar = page.getByRole('toolbar', { name: 'Page footer' });
    await expect(dockBar).toBeVisible();

    const collapse = dockBar.getByRole('button', { name: 'Hide floating dock' });
    await expect(collapse).toHaveAttribute('aria-expanded', 'true');
    await collapse.click();

    const expand = dockBar.getByRole('button', { name: 'Show floating dock' });
    await expect(expand).toHaveAttribute('aria-expanded', 'false');
    await expand.click();
    await expect(dockBar.getByRole('button', { name: 'Hide floating dock' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('visual baseline @visual: Media selection mode active', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-media');
    await group.getByRole('button', { name: 'Select photos' }).click();
    await group.getByRole('list', { name: 'Photo grid' }).getByRole('button').nth(0).click();
    await expectCardScreenshot(page, group, 'group-media-selecting.png');
  });
});
