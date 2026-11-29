import { describe, expect, test } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { OpenSourceThanks } from './OpenSourceThanks';

function renderThanks() {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <OpenSourceThanks />
    </UIFoundation>,
  );
}

describe('OpenSourceThanks', () => {
  test('lists third-party packages with licenses', () => {
    renderThanks();

    expect(screen.getByRole('heading', { level: 2, name: 'Open source thanks' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'React' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'React DOM' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Zod' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Lucide React' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'qrcode' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'jsQR' })).toBeTruthy();
    expect(screen.getAllByText('MIT').length).toBeGreaterThan(0);
    expect(screen.getByText('ISC')).toBeTruthy();
    expect(screen.getByText('Apache-2.0')).toBeTruthy();
  });

  test('notes first-party libraries and build tools', () => {
    renderThanks();
    expect(screen.getByRole('heading', { name: 'First-party libraries' })).toBeTruthy();
    expect(screen.getByText(/@ilovecode33 shared packages/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Build tools' })).toBeTruthy();
  });

  test('links to external sources safely', () => {
    renderThanks();
    const source = screen.getByRole('link', { name: 'View source on GitHub' });
    expect(source.getAttribute('href')).toBe('https://github.com/ilovecode33/nice-details');
    expect(source.getAttribute('rel')).toContain('noreferrer');
    expect(source.getAttribute('target')).toBe('_blank');
  });
});
