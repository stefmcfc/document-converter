import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const noopProps = {
  stylePreset: 'formal-report',
  onStylePresetChange: vi.fn(),
  fontPreset: 'system-sans',
  onFontPresetChange: vi.fn(),
  colorPalette: 'default',
  onColorPaletteChange: vi.fn(),
  codeBlockStyle: 'palette',
  onCodeBlockStyleChange: vi.fn(),
  tableStyle: 'palette',
  onTableStyleChange: vi.fn(),
  headingStyle: 'plain',
  onHeadingStyleChange: vi.fn(),
  pageBreakOnH1: false,
  onPageBreakOnH1Change: vi.fn(),
};

// claude/specs/style-step-sheet-layout.md §9 EARS 1.
import StyleOptionsPanel from './StyleOptionsPanel';

describe('StyleOptionsPanel', () => {
  test('showPrintOptions=false renders only the Document Style section and header', () => {
    render(<StyleOptionsPanel showPrintOptions={false} {...noopProps} />);
    expect(screen.getByRole('heading', { name: 'Document Style', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Font' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Palette' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Code Block' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Table Style' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Header Styling' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Page Breaks' })).toBeNull();
  });

  test('showPrintOptions=true renders every section with its header, in order', () => {
    render(<StyleOptionsPanel showPrintOptions {...noopProps} />);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Document Style',
      'Font',
      'Palette',
      'Code Block',
      'Table Style',
      'Header Styling',
      'Page Breaks',
    ]);
  });

  test('each header precedes its corresponding control', () => {
    render(<StyleOptionsPanel showPrintOptions {...noopProps} />);
    expect(screen.getByRole('radiogroup', { name: /document style/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /document color palette/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /code block style/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /table style/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /heading style/i })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /start a new page at each top-level heading/i })
    ).toBeInTheDocument();
  });
});
