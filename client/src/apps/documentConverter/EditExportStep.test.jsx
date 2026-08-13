import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EditExportStep from './EditExportStep';

function setup(overrides = {}) {
  const props = {
    markdown: '# Doc',
    html: '<h1>Doc</h1>',
    onMarkdownChange: vi.fn(),
    onBlurRerender: vi.fn(),
    outputType: 'document',
    stylePreset: 'formal-report',
    codeBlockStyle: 'palette',
    tableStyle: 'palette',
    onExport: vi.fn().mockResolvedValue(new Blob(['x'])),
    onBackToOutput: vi.fn(),
    ...overrides,
  };
  render(<EditExportStep {...props} />);
  return props;
}

beforeEach(() => {
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
  globalThis.URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('EditExportStep', () => {
  // --- claude/specs/document-converter-merge-docx-pdf-flow.md §8 EARS 4-6 ---

  // claude/specs/style-panel-expansion.md §3 — STYLE_LABELS is a separate hardcoded map from
  // StylePresetSelector.jsx's own array; catches it drifting out of sync again.
  test('the export summary has a real label for every registered document style', () => {
    for (const stylePreset of [
      'formal-report',
      'compact-outline',
      'manuscript',
      'technical-manual',
    ]) {
      const { unmount } = render(
        <EditExportStep
          markdown="# Doc"
          html="<h1>Doc</h1>"
          onMarkdownChange={vi.fn()}
          onBlurRerender={vi.fn()}
          outputType="document"
          stylePreset={stylePreset}
          codeBlockStyle="palette"
          tableStyle="palette"
          onExport={vi.fn()}
          onBackToOutput={vi.fn()}
        />
      );
      expect(screen.getByText(/exporting as/i).textContent).not.toMatch(/undefined/);
      unmount();
    }
  });

  test('outputType=document offers two independent download buttons (EARS 4)', async () => {
    const user = userEvent.setup();
    const props = setup();
    expect(screen.getByText(/exporting as/i)).toHaveTextContent('Document (PDF or Word)');
    expect(screen.getByText(/Formal report/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(props.onExport).toHaveBeenCalledWith('pdf');
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  test('outputType=document: downloading Word calls onExport with docx, not pdf', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /^download word$/i }));
    expect(props.onExport).toHaveBeenCalledWith('docx');
  });

  test('outputType=html offers exactly one HTML download button (EARS 5)', async () => {
    const user = userEvent.setup();
    const props = setup({ outputType: 'html' });
    expect(screen.getByText(/exporting as/i)).toHaveTextContent('HTML');
    expect(screen.queryByRole('button', { name: /^download pdf$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^download word$/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: /^download html$/i }));
    expect(props.onExport).toHaveBeenCalledWith('html');
  });

  test('while one document download is in flight, both document buttons are disabled (EARS 6)', async () => {
    const user = userEvent.setup();
    let resolveExport;
    const onExport = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveExport = resolve;
        })
    );
    setup({ onExport });

    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(screen.getByRole('button', { name: /exporting…/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^download word$/i })).toBeDisabled();

    resolveExport(new Blob(['x']));
    await screen.findByRole('button', { name: /^download pdf$/i });
    expect(screen.getByRole('button', { name: /^download pdf$/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /^download word$/i })).not.toBeDisabled();
  });

  test('editing the textarea reports changes, blur re-renders', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.type(screen.getByLabelText(/document content/i), '!');
    expect(props.onMarkdownChange).toHaveBeenCalled();
    await user.tab();
    expect(props.onBlurRerender).toHaveBeenCalled();
  });

  // claude/specs/stages/15-edit-step-ux-polish.md
  test('dragging the resize handle redistributes height between preview and textarea', () => {
    setup();
    const previewWrapper = document.querySelector('.document-preview-wrapper');
    const textarea = screen.getByLabelText(/document content/i);
    vi.spyOn(previewWrapper, 'getBoundingClientRect').mockReturnValue({ height: 300 });
    vi.spyOn(textarea, 'getBoundingClientRect').mockReturnValue({ height: 200 });
    const handle = screen.getByRole('separator');
    handle.setPointerCapture = vi.fn();

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 140, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 140, pointerId: 1 });

    expect(previewWrapper).toHaveStyle({ height: '340px' });
    expect(textarea).toHaveStyle({ height: '160px' });
  });

  test('the resize handle clamps to a minimum pane height', () => {
    setup();
    const previewWrapper = document.querySelector('.document-preview-wrapper');
    const textarea = screen.getByLabelText(/document content/i);
    vi.spyOn(previewWrapper, 'getBoundingClientRect').mockReturnValue({ height: 300 });
    vi.spyOn(textarea, 'getBoundingClientRect').mockReturnValue({ height: 120 });
    const handle = screen.getByRole('separator');
    handle.setPointerCapture = vi.fn();

    fireEvent.pointerDown(handle, { clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 500, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 500, pointerId: 1 });

    expect(textarea).toHaveStyle({ height: '100px' });
  });

  test('ArrowDown on the resize handle grows the preview and shrinks the textarea', () => {
    setup();
    const previewWrapper = document.querySelector('.document-preview-wrapper');
    const textarea = screen.getByLabelText(/document content/i);
    vi.spyOn(previewWrapper, 'getBoundingClientRect').mockReturnValue({ height: 300 });
    vi.spyOn(textarea, 'getBoundingClientRect').mockReturnValue({ height: 200 });
    const handle = screen.getByRole('separator');

    fireEvent.keyDown(handle, { key: 'ArrowDown' });

    expect(previewWrapper).toHaveStyle({ height: '320px' });
    expect(textarea).toHaveStyle({ height: '180px' });
  });

  test('exposes no AI enhancement controls (removed per claude/specs/remove-document-converter-ai-enhancement.md)', () => {
    setup();
    expect(screen.queryByRole('button', { name: /improve wording/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /expand sections/i })).toBeNull();
    expect(screen.queryByText(/enhancement is unavailable/i)).toBeNull();
  });

  test('the back link calls onBackToOutput', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /change output\/style/i }));
    expect(props.onBackToOutput).toHaveBeenCalled();
  });

  test('shows an error message when export fails', async () => {
    const user = userEvent.setup();
    setup({ onExport: vi.fn().mockRejectedValue(new Error('Export failed.')) });
    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(await screen.findByText('Export failed.')).toBeInTheDocument();
  });
});
