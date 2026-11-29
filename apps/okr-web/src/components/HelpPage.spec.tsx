import { describe, expect, test } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { HelpPage } from './HelpPage';

describe('HelpPage', () => {
  test('renders the localized help text as a readonly document', async () => {
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <HelpPage />
      </UIFoundation>,
    );

    const document = screen.getByLabelText('Help');
    expect(document.getAttribute('aria-readonly')).toBe('true');
    await waitFor(() => expect(document.textContent).toContain('What an OKR is'));
    expect(document.textContent).toContain('end-to-end encrypted');
  });
});
