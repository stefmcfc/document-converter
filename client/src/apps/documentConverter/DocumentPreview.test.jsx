import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import DocumentPreview from './DocumentPreview';

describe('DocumentPreview', () => {
  test('renders the whole document html in one panel with no slide navigation (EARS 15)', () => {
    const { container } = render(
      <DocumentPreview html="<h1>One</h1><p>body</p><h1>Two</h1><p>more</p>" />
    );
    const panel = container.querySelector('.document-preview');
    expect(panel).not.toBeNull();
    expect(panel.innerHTML).toContain('<h1>One</h1>');
    expect(panel.innerHTML).toContain('<h1>Two</h1>');
    expect(container.querySelector('[role="tablist"]')).toBeNull();
  });

  test('exposes the chosen style preset as a data attribute so the preview visually reflects it (EARS 6)', () => {
    const { container, rerender } = render(
      <DocumentPreview html="<p>x</p>" stylePreset="formal-report" />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'formal-report'
    );

    rerender(<DocumentPreview html="<p>x</p>" stylePreset="compact-outline" />);
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'compact-outline'
    );
  });
});
