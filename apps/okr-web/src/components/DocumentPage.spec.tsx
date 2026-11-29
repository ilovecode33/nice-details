import { describe, expect, test } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { UIFoundation } from '@ilovecode33/ui';
import { DICTIONARIES } from '../i18n';
import { DocumentPage } from './DocumentPage';

function renderPage(kind: 'privacy' | 'help' | 'openSource', label: string) {
  return render(
    <UIFoundation dictionaries={DICTIONARIES}>
      <DocumentPage kind={kind} label={label} />
    </UIFoundation>,
  );
}

describe('DocumentPage', () => {
  test('renders the localized privacy policy after its chunk loads', async () => {
    renderPage('privacy', 'Privacy Policy');

    await waitFor(() =>
      expect(screen.getByLabelText('Privacy Policy').textContent).toContain(
        'Information we store',
      ),
    );
    const document = screen.getByLabelText('Privacy Policy');
    expect(document.getAttribute('aria-readonly')).toBe('true');
    expect(document.textContent).toContain('github.com/ilovecode33/nice-details');
  });

  test('renders the help page from its own chunk', async () => {
    renderPage('help', 'Help');

    await waitFor(() =>
      expect(screen.getByLabelText('Help').textContent).toContain(
        'What an OKR is',
      ),
    );
  });

  test('offers a retry when the document cannot be loaded', async () => {
    renderPage('missing' as 'privacy', 'Missing document');

    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  test('renders the open source thanks from its own chunk', async () => {
    renderPage('openSource', 'Open source thanks');

    await waitFor(() =>
      expect(screen.getByLabelText('Open source thanks').textContent).toContain(
        'MIT',
      ),
    );
  });
});
