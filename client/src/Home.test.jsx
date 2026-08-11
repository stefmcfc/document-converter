import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';

describe('Home', () => {
  test('links to the Slide Deck Generator', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /slide deck generator/i })).toHaveAttribute(
      'href',
      '/slide-deck'
    );
  });

  test('links to the Document Converter', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /document converter/i })).toHaveAttribute(
      'href',
      '/document-converter'
    );
  });
});
