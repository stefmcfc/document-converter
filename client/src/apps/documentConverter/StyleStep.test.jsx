import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleStep from './StyleStep';

const printStyleProps = {
  fontPreset: 'system-sans',
  onFontPresetChange: vi.fn(),
  colorPalette: 'default',
  onColorPaletteChange: vi.fn(),
  headingStyle: 'plain',
  onHeadingStyleChange: vi.fn(),
  pageBreakOnH1: false,
  onPageBreakOnH1Change: vi.fn(),
};

beforeEach(() => {
  localStorage.clear();
});

describe('StyleStep', () => {
  test('renders a read-only preview with no editable textarea (EARS 3)', () => {
    render(
      <StyleStep
        format="pdf"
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
        format="pdf"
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
        format="pdf"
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
        format="pdf"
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

  // --- claude/specs/document-style-options-pdf-docx.md §9 EARS 14-16 ---

  test('format=docx shows the font/palette/heading-style/page-break controls (EARS 14)', () => {
    render(
      <StyleStep
        format="docx"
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
  });

  test('format=pdf shows the font/palette/heading-style/page-break controls (EARS 14)', () => {
    render(
      <StyleStep
        format="pdf"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
  });

  test('format=html shows only the existing style-preset picker, none of the new controls (EARS 15)', () => {
    render(
      <StyleStep
        format="html"
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        {...printStyleProps}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByRole('radiogroup', { name: /document style/i })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: /document font/i })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: /document color palette/i })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: /heading style/i })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  test('the preview reflects format and the new controls (EARS 16)', () => {
    const { container } = render(
      <StyleStep
        format="pdf"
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
    expect(panel).toHaveAttribute('data-format', 'pdf');
    expect(panel).toHaveAttribute('data-color-palette', 'teal');
  });

  // --- claude/specs/style-step-sheet-layout.md §9 EARS 6-10 ---

  function renderStep(props = {}) {
    return render(
      <StyleStep
        format="pdf"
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

  test('with no stored preference, renders the classic layout (EARS 6)', () => {
    renderStep();
    expect(screen.getByRole('heading', { name: 'Document Style', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: /customize style/i })).toBeNull();
  });

  test('switching to the sheet layout hides inline controls and shows the trigger + open sheet (EARS 8)', async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(screen.getByRole('radio', { name: 'Sheet' }));

    // No inline copy of the controls outside the sheet.
    expect(screen.getAllByRole('heading', { name: 'Document Style', level: 3 })).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: /customize style/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /customize style/i })).toBeInTheDocument();
  });

  test('the sheet closes via its × and reopens via the trigger, without resetting values (EARS 9, 10)', async () => {
    const user = userEvent.setup();
    const onStylePresetChange = vi.fn();
    renderStep({ onStylePresetChange });
    await user.click(screen.getByRole('radio', { name: 'Sheet' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^close$/i }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: /customize style/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onStylePresetChange).not.toHaveBeenCalled();
  });

  test('closing the sheet does not hide Back/Continue (EARS 10)', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onContinue = vi.fn();
    renderStep({ onBack, onContinue });
    await user.click(screen.getByRole('radio', { name: 'Sheet' }));
    await user.click(screen.getByRole('button', { name: /^close$/i }));

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });

  test('the layout choice persists across remounts via localStorage (EARS 7)', () => {
    const { unmount } = renderStep();
    localStorage.setItem('document-converter-style-layout', 'sheet');
    unmount();

    renderStep();
    expect(screen.getByRole('dialog', { name: /customize style/i })).toBeInTheDocument();
  });
});
