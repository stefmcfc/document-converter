import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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
  backgroundTheme: 'light',
  onBackgroundThemeChange: vi.fn(),
};

// claude/specs/style-step-sheet-layout.md §9 EARS 1.
import StyleOptionsPanel from './StyleOptionsPanel';

describe('StyleOptionsPanel', () => {
  // claude/specs/html-dark-mode-theme.md §7/§10 EARS 10-11 — Font/Palette/Code Block/Table
  // Style/Header Styling now show for every outputType; only Page Breaks stays gated to
  // showPrintOptions (document/PDF/Word), and Theme is the html-only converse.
  test('showPrintOptions=false (html) renders the shared sections plus Theme, not Page Breaks', () => {
    render(<StyleOptionsPanel showPrintOptions={false} {...noopProps} />);
    expect(screen.getByRole('heading', { name: 'Document Style', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Font', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Palette', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Code Block', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Table Style', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Header Styling', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Theme', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Page Breaks' })).toBeNull();
  });

  test('showPrintOptions=true (document) renders every section with its header, in order, not Theme', () => {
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
    expect(screen.queryByRole('heading', { name: 'Theme' })).toBeNull();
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

  test('the Theme radiogroup renders when showPrintOptions=false (html)', () => {
    render(<StyleOptionsPanel showPrintOptions={false} {...noopProps} />);
    expect(screen.getByRole('radiogroup', { name: /background theme/i })).toBeInTheDocument();
  });

  // claude/specs/style-panel-expansion.md §1 EARS 1-3. Only Document Style starts open — it's
  // the one section shown regardless of showPrintOptions; every other section starts closed.
  test('every section is a <details>; only Document Style starts open', () => {
    render(<StyleOptionsPanel showPrintOptions {...noopProps} />);
    const documentStyleSection = screen
      .getByRole('heading', { name: 'Document Style', level: 3 })
      .closest('details');
    const tableSection = screen
      .getByRole('heading', { name: 'Table Style', level: 3 })
      .closest('details');
    expect(documentStyleSection).not.toBeNull();
    expect(documentStyleSection).toHaveAttribute('open');
    expect(tableSection).not.toBeNull();
    expect(tableSection).not.toHaveAttribute('open');
  });

  test('toggling one section does not affect another', async () => {
    const user = userEvent.setup();
    render(<StyleOptionsPanel showPrintOptions {...noopProps} />);
    const tableSection = screen
      .getByRole('heading', { name: 'Table Style', level: 3 })
      .closest('details');
    const fontSection = screen.getByRole('heading', { name: 'Font', level: 3 }).closest('details');

    await user.click(screen.getByText('Table Style'));

    expect(tableSection).toHaveAttribute('open');
    expect(fontSection).not.toHaveAttribute('open');
  });
});
