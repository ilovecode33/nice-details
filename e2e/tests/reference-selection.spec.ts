import { expect, test } from '@playwright/test';
import { expectPreviewScreenshot, loadReference } from './helpers';

test.describe('Reference selection & input controls', () => {
  test('Switch toggles aria-checked and status @visual', async ({ page }) => {
    const preview = await loadReference(page, 'Switch');
    const toggle = preview.getByRole('switch', { name: 'Auto backup' });

    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(preview.getByRole('status')).toHaveText('Disabled');

    await expectPreviewScreenshot(page, preview, 'reference-switch-off.png');
  });

  test('Segmented switches selected tab and blocks disabled option', async ({ page }) => {
    const preview = await loadReference(page, 'Segmented');
    const activeTab = preview.getByRole('tab', { name: 'Active' });
    const disabledTab = preview.getByRole('tab', { name: 'Disabled' });

    await expect(disabledTab).toBeDisabled();
    await activeTab.click();
    await expect(activeTab).toHaveAttribute('aria-selected', 'true');
    await expect(preview.getByRole('status')).toHaveText('Active');
  });

  test('Select supports click selection, Escape close, and tight snapshot @visual', async ({
    page,
  }) => {
    const preview = await loadReference(page, 'Select');
    const toneSelect = preview.getByRole('combobox', { name: 'Photo tone', exact: true });
    const disabledSelect = preview.getByRole('combobox', { name: 'Photo tone (Disabled)' });

    await expect(disabledSelect).toBeDisabled();
    await expectPreviewScreenshot(page, preview, 'reference-select-closed.png');

    await toneSelect.click();
    const listbox = preview.getByRole('listbox');
    await expect(listbox).toBeVisible();
    await listbox.getByRole('option', { name: 'Violet' }).click();

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText('Violet');
    await expect(preview.getByRole('status')).toHaveText('Current tone: Violet');

    await toneSelect.click();
    await expect(listbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
  });

  test('Select opens on vertical drag and commits the option released over', async ({ page }) => {
    const preview = await loadReference(page, 'Select');
    const toneSelect = preview.getByRole('combobox', { name: 'Photo tone', exact: true });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 42, { steps: 8 });

    const listbox = preview.getByRole('listbox');
    await expect(listbox).toBeVisible();

    const oceanOption = listbox.getByRole('option', { name: 'Ocean blue' });
    const optBox = await oceanOption.boundingBox();
    expect(optBox).not.toBeNull();

    await page.mouse.move(
      optBox!.x + optBox!.width / 2,
      optBox!.y + optBox!.height / 2,
      { steps: 6 },
    );
    await page.mouse.up();

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText('Ocean blue');
    await expect(preview.getByRole('status')).toHaveText('Current tone: Ocean blue');
  });

  test('Select ignores a quick touch swipe and opens only after the 450ms long press', async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, 'Touch long-press protection applies to touch pointers');
    const preview = await loadReference(page, 'Select');
    const toneSelect = preview.getByRole('combobox', { name: 'Photo tone', exact: true });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = Math.round(box!.x + box!.width / 2);
    const startY = Math.round(box!.y + box!.height / 2);
    const cdp = await page.context().newCDPSession(page);
    const listbox = preview.getByRole('listbox');

    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: startX, y: startY, id: 1 }],
    });
    await page.waitForTimeout(80);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: startX, y: startY + 45, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect(listbox).toBeHidden();

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const freshBox = await toneSelect.boundingBox();
    const holdX = Math.round(freshBox!.x + freshBox!.width / 2);
    const holdY = Math.round(freshBox!.y + freshBox!.height / 2);

    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: holdX, y: holdY, id: 2 }],
    });
    await page.waitForTimeout(520);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: holdX, y: holdY + 45, id: 2 }],
    });

    await expect(listbox).toBeVisible();

    const forestOption = listbox.getByRole('option', { name: 'Forest green' });
    const optBox = await forestOption.boundingBox();
    expect(optBox).not.toBeNull();

    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: Math.round(optBox!.x + optBox!.width / 2),
          y: Math.round(optBox!.y + optBox!.height / 2),
          id: 2,
        },
      ],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });

    await expect(listbox).toBeHidden();
    await expect(toneSelect).toContainText('Forest green');
  });

  test('Checkbox and RadioGroup sync checked states and keyboard navigation', async ({ page }) => {
    const checkPreview = await loadReference(page, 'Checkbox');
    const checkbox = checkPreview.getByRole('checkbox', { name: 'Keep original photos' });
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');
    await checkbox.click();
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');

    const radioPreview = await loadReference(page, 'RadioGroup');
    const privateRadio = radioPreview.getByRole('radio', { name: 'Private' });
    const sharedRadio = radioPreview.getByRole('radio', { name: 'Shared with family' });
    await expect(privateRadio).toHaveAttribute('aria-checked', 'true');
    await privateRadio.press('ArrowDown');
    await expect(sharedRadio).toHaveAttribute('aria-checked', 'true');
    await expect(radioPreview.getByRole('status')).toHaveText('Shared with family');
  });

  test('Chip, Stepper, and SliderRow enforce bounds and multi-select', async ({ page }) => {
    const chipPreview = await loadReference(page, 'Chip');
    const recentChip = chipPreview.getByRole('button', { name: 'Recent' });
    await expect(recentChip).toHaveAttribute('aria-pressed', 'false');
    await recentChip.click();
    await expect(recentChip).toHaveAttribute('aria-pressed', 'true');
    await expect(chipPreview.getByRole('status')).toHaveText('Selected: 2');

    const stepperPreview = await loadReference(page, 'Stepper');
    const decrease = stepperPreview.getByRole('button', { name: /Decrease/i });
    const increase = stepperPreview.getByRole('button', { name: /Increase/i });
    await decrease.click();
    await expect(decrease).toBeDisabled();
    await expect(stepperPreview.getByText('Copies: 1')).toBeVisible();
    for (let i = 0; i < 4; i += 1) await increase.click();
    await expect(increase).toBeDisabled();
    await expect(stepperPreview.getByText('Copies: 5')).toBeVisible();

    const sliderPreview = await loadReference(page, 'SliderRow');
    const slider = sliderPreview.getByRole('slider');
    await slider.fill('100');
    await expect(sliderPreview.getByText('100%')).toBeVisible();
  });
});
