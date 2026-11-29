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
    expect(screen.getByText(/local-first personal OKR app/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Data stays on your device' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Optional sync is end-to-end encrypted' }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'No accounts, no tracking' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'When the app uses the network' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Third-party software' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Your control' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Changes to this policy' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contact' })).toBeTruthy();
  });

  test('describes end-to-end encrypted sync accurately', () => {
    renderPolicy();
    expect(screen.getByText(/AES-256-GCM/)).toBeTruthy();
    expect(screen.getByText(/link fragment/)).toBeTruthy();
  });
});
