import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleStep from './StyleStep';

const printStyleProps = {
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

describe('StyleStep', () => {
  test('renders a read-only preview with no editable textarea (EARS 3)', () => {
    render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<h1>Title</h1><p>body text</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByText('body text')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('the preview reflects the chosen style preset (EARS 6)', () => {
    const { container, rerender } = render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'formal-report'
    );

    rerender(
      <StyleStep
        outputType="document"
        stylePreset="compact-outline"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'compact-outline'
    );
  });

  test('selecting a style reports it, Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const onStylePresetChange = vi.fn();
    const onContinue = vi.fn();
    const onBack = vi.fn();
    render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={onStylePresetChange}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={onBack}
        onContinue={onContinue}
      />
    );

    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    expect(onStylePresetChange).toHaveBeenCalledWith('compact-outline');

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });

  // --- claude/specs/document-converter-merge-docx-pdf-flow.md §8 EARS 2-3; superseded by
  // claude/specs/html-dark-mode-theme.md §2/§10 EARS 10-11 — font/palette/heading-style now
  // show for every outputType, only Page Breaks vs. Theme differ by outputType. ---

  test('outputType=document shows the font/palette/heading-style/page-break controls, not Theme (EARS 2)', () => {
    render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /document color palette/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /heading style/i })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /start a new page at each top-level heading/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: /background theme/i })).toBeNull();
  });

  test('outputType=html shows the style-preset picker plus font/palette/heading-style/Theme, not page breaks (EARS 3)', () => {
    render(
      <StyleStep
        outputType="html"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByRole('radiogroup', { name: /document style/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /document color palette/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /heading style/i })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: /background theme/i })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  test('the preview reflects outputType and the new controls (EARS 8)', () => {
    const { container } = render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        colorPalette="teal"
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    const panel = container.querySelector('.document-preview');
    expect(panel).toHaveAttribute('data-output-type', 'document');
    expect(panel).toHaveAttribute('data-color-palette', 'teal');
    expect(panel).toHaveAttribute('data-background-theme', 'light');
  });

  // --- claude/specs/stages/16-remove-classic-style-layout.md — the "sheet" layout is now the
  // only one; there's no more toggle or localStorage preference to switch away from it. ---

  function renderStep(props = {}) {
    return render(
      <StyleStep
        outputType="document"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<h1>Title</h1><p>body text</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
        {...props}
      />
    );
  }

  test('the customize-style sheet is open by default, with no layout toggle', () => {
    renderStep();
    expect(screen.getByRole('dialog', { name: /customize style/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Document Style', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /customize style/i })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: /style step layout/i })).toBeNull();
  });

  test('the sheet closes via its × and reopens via the trigger, without resetting values', async () => {
    const user = userEvent.setup();
    const onStylePresetChange = vi.fn();
    renderStep({ onStylePresetChange });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^close$/i }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: /customize style/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onStylePresetChange).not.toHaveBeenCalled();
  });

  test('closing the sheet does not hide Back/Continue', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onContinue = vi.fn();
    renderStep({ onBack, onContinue });
    await user.click(screen.getByRole('button', { name: /^close$/i }));

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
