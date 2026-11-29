import { describe, expect, test } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { PrivacyPolicy } from './PrivacyPolicy';

describe('PrivacyPolicy', () => {
  test('renders the localized policy as a readonly document', async () => {
    render(
      <UIFoundation dictionaries={DICTIONARIES}>
        <PrivacyPolicy />
      </UIFoundation>,
    );

    const document = screen.getByLabelText('Privacy Policy');
    expect(document.getAttribute('aria-readonly')).toBe('true');
    await waitFor(() => expect(document.textContent).toContain('Information we store'));
    expect(document.textContent).toContain('256-bit AES-GCM');
    expect(document.textContent).toContain('github.com/ilovecode33/nice-details');
  });
});
