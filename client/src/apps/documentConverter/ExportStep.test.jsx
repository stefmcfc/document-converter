import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExportStep from './ExportStep';

beforeEach(() => {
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
  globalThis.URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ExportStep', () => {
  test('offers exactly three formats and a style preset choice (EARS 17)', () => {
    render(<ExportStep markdown="# Doc" onExport={vi.fn()} />);
    const formatGroup = screen.getByRole('radiogroup', { name: /export format/i });
    expect(formatGroup.querySelectorAll('[role="radio"]')).toHaveLength(3);
    expect(screen.getByRole('radiogroup', { name: /document style/i })).toBeInTheDocument();
  });

  test('exporting downloads a file with the chosen format and style preset', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn().mockResolvedValue(new Blob(['x']));
    render(<ExportStep markdown="# Doc" onExport={onExport} />);

    await user.click(screen.getByRole('radio', { name: /word/i }));
    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(onExport).toHaveBeenCalledWith('# Doc', 'docx', 'compact-outline');
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  test('the download control is disabled while a request is in flight (EARS 17)', async () => {
    const user = userEvent.setup();
    let resolveExport;
    const onExport = vi.fn(() => new Promise((resolve) => (resolveExport = resolve)));
    render(<ExportStep markdown="# Doc" onExport={onExport} />);

    await user.click(screen.getByRole('button', { name: /download/i }));
    expect(screen.getByRole('button', { name: /exporting/i })).toBeDisabled();

    resolveExport(new Blob(['x']));
    expect(await screen.findByRole('button', { name: /download/i })).toBeEnabled();
  });

  test('shows an error message when export fails', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn().mockRejectedValue(new Error('Export failed.'));
    render(<ExportStep markdown="# Doc" onExport={onExport} />);

    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(await screen.findByText('Export failed.')).toBeInTheDocument();
  });
});
