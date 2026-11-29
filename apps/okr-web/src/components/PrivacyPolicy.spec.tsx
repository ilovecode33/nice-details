import { describe, expect, test } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { PrivacyPolicy } from './PrivacyPolicy';

function renderPolicy() {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <PrivacyPolicy />
    </UIFoundation>,
  );
}

describe('PrivacyPolicy', () => {
  test('renders a titled policy with all sections', () => {
    renderPolicy();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Privacy Policy' }),
    ).toBeTruthy();
    expect(screen.getByText(/keeps your data on your device/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Your data stays local' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Encrypted sync is optional' }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'No tracking' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'You are in control' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contact' })).toBeTruthy();
  });

  test('describes end-to-end encrypted sync accurately', () => {
    renderPolicy();
    expect(screen.getByText(/AES-256-GCM/)).toBeTruthy();
    expect(screen.getByText(/The key stays in the link/)).toBeTruthy();
  });
});
