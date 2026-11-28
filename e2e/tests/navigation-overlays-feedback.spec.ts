import { expect, test } from '@playwright/test';
import { expectCardScreenshot, loadDetails } from './helpers';

test.describe('Navigation, Overlays, and Feedback states', () => {
  test('Navigation: TabBar switches views, NavBar back restores, List & Disclosure toggle', async ({
    page,
  }) => {
    await loadDetails(page);
    const group = page.locator('#group-navigation');

    // List row select + expand
    const travelRow = group.getByRole('button', { name: /Travel album/ });
    await expect(travelRow).toHaveAttribute('aria-expanded', 'false');
    await travelRow.click();
    await expect(travelRow).toHaveAttribute('aria-expanded', 'true');
    await expect(travelRow).toHaveAttribute('aria-current', 'true');
    await expect(group.getByTestId('nav-selected')).toContainText('Selected: Travel album');

    // Disclosure: first starts expanded, second starts collapsed
    const detailsBtn = group.getByRole('button', { name: 'Library details' });
    const syncBtn = group.getByRole('button', { name: 'Sync settings' });
    await expect(detailsBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(syncBtn).toHaveAttribute('aria-expanded', 'false');
    await detailsBtn.click();
    await syncBtn.click();
    await expect(detailsBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(syncBtn).toHaveAttribute('aria-expanded', 'true');

    // TabBar switches panel, NavBar Back resets to Albums
    await group.getByRole('tab', { name: 'Shared' }).click();
    await expect(group.getByTestId('nav-tab-panel')).toContainText('Shared albums appear here');

    await group.getByRole('tab', { name: /Archive/ }).click();
    await expect(group.getByText('No archived albums')).toBeVisible();

    await group.getByRole('button', { name: 'Back' }).click();
    await expect(group.getByRole('list', { name: 'Album rows' })).toBeVisible();
  });

  test('Overlays: Sheet, ActionSheet, AlertDialog cancel/confirm, and Popover', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-overlays');

    // Sheet open & Escape close
    await group.getByRole('button', { name: 'Open sheet' }).click();
    const sheet = page.getByRole('dialog', { name: 'Library features' });
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();

    // ActionSheet pick an action -> closes & records outcome
    await group.getByRole('button', { name: 'Action sheet' }).click();
    const actionSheet = page.getByRole('dialog', { name: 'More actions' });
    await expect(actionSheet).toBeVisible();
    await actionSheet.getByRole('button', { name: 'Share album' }).click();
    await expect(actionSheet).toBeHidden();
    await expect(group.getByTestId('overlay-status')).toContainText('Last overlay action: Share album');

    // AlertDialog cancel keeps previous outcome; confirm updates outcome
    await group.getByRole('button', { name: 'Confirmation' }).click();
    const alertDialog = page.getByRole('dialog', { name: 'Delete photo?' });
    await alertDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(alertDialog).toBeHidden();
    await expect(group.getByTestId('overlay-status')).toContainText('Share album');

    await group.getByRole('button', { name: 'Confirmation' }).click();
    await alertDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(alertDialog).toBeHidden();
    await expect(group.getByTestId('overlay-status')).toContainText('Last overlay action: Delete');

    // Popover toggle & Escape close
    const popBtn = group.getByRole('button', { name: 'Popover' });
    await popBtn.click();
    const popover = page.getByRole('dialog', { name: 'Tips' });
    await expect(popover).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
  });

  test('Feedback: Banner tones (info/success/danger), dismiss/restore, and Toast Undo', async ({
    page,
  }) => {
    await loadDetails(page);
    const group = page.locator('#group-feedback');

    await expect(group.getByRole('status').filter({ hasText: 'Upload is running' })).toBeVisible();

    await group.getByRole('tab', { name: 'Danger' }).click();
    const dangerBanner = group.getByRole('alert');
    await expect(dangerBanner).toContainText('2 photos could not be uploaded');

    await dangerBanner.getByRole('button', { name: 'Dismiss' }).click();
    await expect(dangerBanner).toBeHidden();

    const restoreBtn = group.getByRole('button', { name: 'Restore banner' });
    await restoreBtn.click();
    await expect(group.getByRole('alert')).toBeVisible();

    // Trigger Toast via button and verify Undo
    await group.getByRole('button', { name: 'Show toast' }).click();
    const toast = page.getByRole('alert').filter({ hasText: 'Upload needs attention' });
    await expect(toast).toBeVisible();
    await toast.getByRole('button', { name: 'Undo' }).click();
    await expect(toast).toBeHidden();
    await expect(group.getByTestId('feedback-status')).toHaveText('Action undone');
  });

  test('visual baseline @visual: Feedback danger banner and AlertDialog', async ({ page }) => {
    await loadDetails(page);
    const feedback = page.locator('#group-feedback');
    await feedback.getByRole('tab', { name: 'Danger' }).click();
    await expectCardScreenshot(page, feedback, 'group-feedback-danger.png');

    await page.locator('#group-overlays').getByRole('button', { name: 'Confirmation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete photo?' });
    await expect(dialog).toBeVisible();
    await expect(page).toHaveScreenshot('overlay-alertdialog-open.png', { animations: 'disabled' });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  });
});
