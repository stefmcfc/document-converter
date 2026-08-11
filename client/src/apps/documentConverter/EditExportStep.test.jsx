import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EditExportStep from './EditExportStep';

function setup(overrides = {}) {
  const props = {
    markdown: '# Doc',
    html: '<h1>Doc</h1>',
    onMarkdownChange: vi.fn(),
    onBlurRerender: vi.fn(),
    onEnhance: vi.fn().mockResolvedValue(undefined),
    onRevert: vi.fn(),
    format: 'docx',
    stylePreset: 'formal-report',
    onExport: vi.fn().mockResolvedValue(new Blob(['x'])),
    enhancementAvailable: true,
    onBackToFormat: vi.fn(),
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
  test('shows the chosen format and style, and downloads on export (EARS 8)', async () => {
    const user = userEvent.setup();
    const props = setup();
    expect(screen.getByText(/exporting as/i)).toHaveTextContent('Word');
    expect(screen.getByText(/Formal report/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^download word$/i }));
    expect(props.onExport).toHaveBeenCalled();
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  test('editing the textarea reports changes, blur re-renders', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.type(screen.getByLabelText(/document content/i), '!');
    expect(props.onMarkdownChange).toHaveBeenCalled();
    await user.tab();
    expect(props.onBlurRerender).toHaveBeenCalled();
  });

  test('enhancing offers a revert that restores the pre-enhance snapshot (EARS from stage 4, unchanged)', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /improve wording/i }));
    expect(props.onEnhance).toHaveBeenCalledWith('improve');

    const revert = await screen.findByRole('button', { name: /revert all \(1\)/i });
    await user.click(revert);
    expect(props.onRevert).toHaveBeenCalledWith({ markdown: '# Doc', html: '<h1>Doc</h1>' });
  });

  test('shows the unavailable notice instead of controls when enhancement is off', () => {
    setup({ enhancementAvailable: false });
    expect(screen.getByText(/enhancement is unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /improve wording/i })).toBeNull();
  });

  test('the back link calls onBackToFormat', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /change format\/style/i }));
    expect(props.onBackToFormat).toHaveBeenCalled();
  });

  test('shows an error message when export fails', async () => {
    const user = userEvent.setup();
    setup({ onExport: vi.fn().mockRejectedValue(new Error('Export failed.')) });
    await user.click(screen.getByRole('button', { name: /^download/i }));
    expect(await screen.findByText('Export failed.')).toBeInTheDocument();
  });
});
