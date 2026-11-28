import { expect, test } from '@playwright/test';
import { expectCardScreenshot, loadDetails } from './helpers';

test.describe('Selection and Form component states', () => {
  test('Selection controls update ARIA states, disabled select, bounds, and live summary', async ({
    page,
  }) => {
    await loadDetails(page);
    const group = page.locator('#group-selection');
    const summary = group.getByTestId('selection-summary');

    await expect(summary).toContainText('all · On · Warm orange · 75% · private · favorites · 1');

    // Segmented control
    const archivedTab = group.getByRole('tab', { name: 'Archived' });
    await archivedTab.click();
    await expect(archivedTab).toHaveAttribute('aria-selected', 'true');

    // Switch
    const sw = group.getByRole('switch', { name: 'Auto backup' });
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'false');

    // Select (interactive)
    const toneSelect = group.getByRole('combobox', { name: /Photo tone/ });
    await toneSelect.click();
    await group.getByRole('listbox').getByRole('option', { name: 'Ocean blue' }).click();

    // Select (disabled)
    const disabledSelect = group.getByRole('combobox', { name: /Share link expiry/ });
    await expect(disabledSelect).toBeDisabled();

    // SliderRow -> synced ProgressBar in #group-feedback
    const slider = group.getByRole('slider');
    await slider.fill('90');
    await slider.dispatchEvent('change');
    await expect(
      page.locator('#group-feedback').getByRole('progressbar'),
    ).toHaveAttribute('aria-valuenow', '90');

    // Checkbox
    const checkbox = group.getByRole('checkbox', { name: 'Keep original photos' });
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');
    await checkbox.click();
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');

    // RadioGroup
    const sharedRadio = group.getByRole('radio', { name: 'Shared with family' });
    await sharedRadio.click();
    await expect(sharedRadio).toHaveAttribute('aria-checked', 'true');

    // Chip
    const recentChip = group.getByRole('button', { name: 'Recent' });
    await recentChip.click();
    await expect(recentChip).toHaveAttribute('aria-pressed', 'true');

    // Stepper min/max bounds
    const dec = group.getByRole('button', { name: 'Decrease Copies' });
    const inc = group.getByRole('button', { name: 'Increase Copies' });
    await expect(dec).toBeDisabled();
    for (let step = 0; step < 4; step += 1) await inc.click();
    await expect(inc).toBeDisabled();

    await expect(summary).toContainText(
      'archived · Off · Ocean blue · 90% · shared · recent · 5',
    );
  });

  test('Forms: validation error -> fix -> submit confirmation, plus live SearchBar empty/match states', async ({
    page,
  }) => {
    await loadDetails(page);
    const group = page.locator('#group-forms');

    // Empty submit shows alert error and sets aria-invalid
    await group.getByRole('button', { name: 'Create album' }).click();
    const albumInput = group.getByRole('textbox', { name: 'Album name' });
    await expect(albumInput).toHaveAttribute('aria-invalid', 'true');
    await expect(group.getByRole('alert')).toContainText('Please enter an album name first');

    // Typing clears error; submitting shows confirmation output
    await albumInput.fill('Autumn Kyoto');
    await expect(albumInput).not.toHaveAttribute('aria-invalid', 'true');
    await group.getByRole('textbox', { name: 'Notes' }).fill('Golden hour walks');
    await group.getByRole('spinbutton', { name: 'Budget' }).fill('45');
    await group.getByRole('button', { name: 'Create album' }).click();
    await expect(group.getByTestId('form-submitted')).toContainText(
      'Created: Autumn Kyoto · 1 · 2026-11-21 · 45',
    );

    // SearchBar match vs empty state
    const search = group.getByRole('searchbox', { name: 'Find photos' });
    await search.fill('Travel');
    await expect(group.getByTestId('search-results')).toContainText('Travel album');

    await search.fill('zzzz-none');
    await expect(group.getByText('No photos found')).toBeVisible();
  });

  test('visual baseline @visual: Form validation error state vs submitted state', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-forms');

    await group.getByRole('button', { name: 'Create album' }).click();
    await expect(group.getByRole('alert')).toBeVisible();
    await expectCardScreenshot(page, group, 'group-forms-error.png');

    await group.getByRole('textbox', { name: 'Album name' }).fill('Summer trip');
    await group.getByRole('button', { name: 'Create album' }).click();
    await expect(group.getByTestId('form-submitted')).toBeVisible();
    await expectCardScreenshot(page, group, 'group-forms-submitted.png');
  });
});
