import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SlidePreview from './SlidePreview';

describe('SlidePreview', () => {
  test('renders the slide title and sanitized html body', () => {
    render(<SlidePreview slide={{ title: 'My Title', html: '<p>Body text</p>' }} />);
    expect(screen.getByRole('heading', { name: 'My Title' })).toBeInTheDocument();
    expect(screen.getByText('Body text')).toBeInTheDocument();
  });

  test('renders without a heading when the slide has no title', () => {
    render(<SlidePreview slide={{ title: null, html: '<p>Body</p>' }} />);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
