import { describe, expect, test } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { HelpPage } from './HelpPage';

function renderHelp() {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <HelpPage />
    </UIFoundation>,
  );
}

describe('HelpPage', () => {
  test('renders all help sections', () => {
    renderHelp();

    expect(screen.getByRole('heading', { level: 2, name: 'Help' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'What is an OKR?' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sync' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Need help?' })).toBeTruthy();
  });
});
