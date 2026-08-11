import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppShell from './AppShell';

beforeEach(() => {
  window.localStorage.clear();
});

describe('AppShell', () => {
  test('renders a home link, the palette switcher, and its children on every page', () => {
    render(
      <MemoryRouter>
        <AppShell>
          <p>page content</p>
        </AppShell>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /markdown converter/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('combobox', { name: /accent color palette/i })).toBeInTheDocument();
    expect(screen.getByText('page content')).toBeInTheDocument();
  });
});
