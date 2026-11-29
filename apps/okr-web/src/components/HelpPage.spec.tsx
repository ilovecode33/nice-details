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
    expect(screen.getByRole('heading', { name: 'Getting started' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Tracking progress' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Syncing two devices' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Privacy and your data' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Troubleshooting' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Get help' })).toBeTruthy();
  });

  test('links to the open source project', () => {
    renderHelp();
    const link = screen.getByRole('link', { name: 'View source on GitHub' });
    expect(link.getAttribute('href')).toBe('https://github.com/ilovecode33/nice-details');
  });
});
