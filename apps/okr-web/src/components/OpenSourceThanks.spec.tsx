import { describe, expect, test } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { OpenSourceThanks } from './OpenSourceThanks';

describe('OpenSourceThanks', () => {
  test('renders third-party packages and licenses as a readonly document', async () => {
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <OpenSourceThanks />
      </UIFoundation>,
    );

    const document = screen.getByLabelText('Open source thanks');
    expect(document.getAttribute('aria-readonly')).toBe('true');
    await waitFor(() => expect(document.textContent).toContain('Lucide React'));
    expect(document.textContent).toContain('Apache-2.0');
    expect(document.textContent).toContain('MIT');
    expect(document.textContent).toContain('@ilovecode33');
  });
});
