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

  test('exposes outputType/font/palette/heading-style/page-break as data attributes (EARS 16)', () => {
    const { container } = render(
      <DocumentPreview
        html="<p>x</p>"
        outputType="document"
        fontPreset="classic-serif"
        colorPalette="teal"
        codeBlockStyle="grey"
        tableStyle="black"
        headingStyle="shaded"
        pageBreakOnH1
      />
    );
    const panel = container.querySelector('.document-preview');
    expect(panel).toHaveAttribute('data-output-type', 'document');
    expect(panel).toHaveAttribute('data-font-preset', 'classic-serif');
    expect(panel).toHaveAttribute('data-color-palette', 'teal');
    expect(panel).toHaveAttribute('data-code-block-style', 'grey');
    expect(panel).toHaveAttribute('data-table-style', 'black');
    expect(panel).toHaveAttribute('data-heading-style', 'shaded');
    expect(panel).toHaveAttribute('data-page-break-h1', 'true');
  });

  // claude/specs/html-dark-mode-theme.md §7, EARS 12.
  test('exposes backgroundTheme as a data attribute so the html preview reflects it', () => {
    const { container, rerender } = render(
      <DocumentPreview html="<p>x</p>" outputType="html" backgroundTheme="light" />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-background-theme',
      'light'
    );

    rerender(<DocumentPreview html="<p>x</p>" outputType="html" backgroundTheme="dark" />);
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-background-theme',
      'dark'
    );
  });
});
