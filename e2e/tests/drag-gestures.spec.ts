import { expect, test } from '@playwright/test';
import { loadDetails } from './helpers';

test.describe('Dynamic drag gestures', () => {
  test('Button deforms while dragged and snaps back without firing click', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-button');
    const primary = group.getByRole('button', { name: 'Primary action' });

    await primary.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await primary.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 120, startY, { steps: 12 });

    // During drag, useDeform applies its resisted translate3d + scale transform.
    const dragTransform = await primary.evaluate((el) => {
      const computed = getComputedStyle(el).transform;
      return {
        inline: el.style.transform,
        tx: computed === 'none' ? 0 : new DOMMatrix(computed).e,
      };
    });
    expect(dragTransform.inline).toContain('translate3d(');
    expect(dragTransform.inline).toContain('scale(');
    expect(dragTransform.tx).toBeGreaterThan(0.9);

    await page.mouse.up();

    // Release suppresses the trailing synthetic click and springs back to rest.
    await expect(group.getByText('Last action: Primary action')).toHaveCount(0);
    await expect
      .poll(() =>
        primary.evaluate((el) => {
          const t = getComputedStyle(el).transform;
          return t === 'none' ? 0 : Math.abs(new DOMMatrix(t).e);
        }),
      )
      .toBeLessThan(0.5);
  });

  test('Select opens on vertical drag and commits the option released over', async ({ page }) => {
    await loadDetails(page);
    const group = page.locator('#group-selection');
    const toneSelect = group.getByRole('combobox', { name: /Photo tone/ });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 42, { steps: 8 });

    const listbox = group.getByRole('listbox');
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
    await expect(group.getByTestId('selection-summary')).toContainText('Ocean blue');
  });

  test('Select ignores a quick touch swipe and opens only after the 450ms long press', async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, 'Touch long-press protection applies to touch pointers');
    await loadDetails(page);
    const group = page.locator('#group-selection');
    const toneSelect = group.getByRole('combobox', { name: /Photo tone/ });

    await toneSelect.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const box = await toneSelect.boundingBox();
    expect(box).not.toBeNull();

    const startX = Math.round(box!.x + box!.width / 2);
    const startY = Math.round(box!.y + box!.height / 2);
    const cdp = await page.context().newCDPSession(page);
    const listbox = group.getByRole('listbox');

    // Quick vertical touch drag (< 450ms) must not steal page scrolling.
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

    // Holding >= 450ms before dragging arms the gesture and opens the menu.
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

  test('DockNavigation pill slides during drag and switches active item on release', async ({
    page,
  }) => {
    await loadDetails(page);
    await page.locator('#group-selection').evaluate((el) =>
      el.scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
    // Let the scroll listener settle activeGroup and show the floating dock.
    const dockBar = page.getByRole('toolbar', { name: 'Page footer' });
    await expect(dockBar).toBeVisible();

    const activeBtn = dockBar.locator('[data-active="true"]');
    await expect(activeBtn).toBeVisible();
    const activeBox = await activeBtn.boundingBox();
    expect(activeBox).not.toBeNull();

    // Pick another tab on the same visual row so the drag is purely horizontal.
    const buttons = dockBar.locator('[data-ui="dock"] button');
    const count = await buttons.count();
    let targetIndex = -1;
    let targetBox: NonNullable<typeof activeBox> | null = null;
    for (let i = 0; i < count; i += 1) {
      const candidate = buttons.nth(i);
      const isCurrent = await candidate.getAttribute('data-active');
      if (isCurrent === 'true') continue;
      const candidateBox = await candidate.boundingBox();
      if (candidateBox && Math.abs(candidateBox.y - activeBox!.y) < 4) {
        targetIndex = i;
        targetBox = candidateBox;
        break;
      }
    }
    expect(targetIndex).toBeGreaterThanOrEqual(0);
    expect(targetBox).not.toBeNull();
    const targetName = (await buttons.nth(targetIndex).textContent())?.trim() ?? '';

    const startX = activeBox!.x + activeBox!.width / 2;
    const startY = activeBox!.y + activeBox!.height / 2;
    const endX = targetBox!.x + targetBox!.width / 2;
    const endY = targetBox!.y + targetBox!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 14 });

    // Confirm the sliding pill shift layer moved horizontally while dragging.
    const shiftTx = await dockBar
      .locator('[data-ui="dock__thumb-shift"]')
      .evaluate((el) => {
        const t = getComputedStyle(el).transform;
        return t === 'none' ? 0 : Math.abs(new DOMMatrix(t).e);
      });
    expect(shiftTx).toBeGreaterThan(5);

    await page.mouse.up();

    await expect(dockBar.getByRole('button', { name: targetName })).toHaveAttribute(
      'data-active',
      'true',
    );
  });
});
