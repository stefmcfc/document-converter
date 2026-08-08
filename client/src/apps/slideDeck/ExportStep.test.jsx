import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExportStep from './ExportStep';

const slidesWithNotes = [{ id: 1, content: 'a', notes: 'some notes' }];
const slidesWithoutNotes = [{ id: 1, content: 'a', notes: '' }];

beforeEach(() => {
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
  globalThis.URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ExportStep', () => {
  test('the notes checkbox is disabled when no slide has notes', () => {
    render(<ExportStep slides={slidesWithoutNotes} theme="light" onExport={vi.fn()} />);
    expect(screen.getByRole('checkbox', { name: /speaker notes/i })).toBeDisabled();
  });

  test('exporting downloads a file with the chosen format, theme, and notes flag', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn().mockResolvedValue(new Blob(['x']));
    render(<ExportStep slides={slidesWithNotes} theme="dark" onExport={onExport} />);

    await user.click(screen.getByRole('checkbox', { name: /speaker notes/i }));
    await user.click(screen.getByRole('radio', { name: /html/i }));
    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(onExport).toHaveBeenCalledWith(slidesWithNotes, 'html', 'dark', true);
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  test('shows an error message when export fails', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn().mockRejectedValue(new Error('Export failed.'));
    render(<ExportStep slides={slidesWithoutNotes} theme="light" onExport={onExport} />);

    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(await screen.findByText('Export failed.')).toBeInTheDocument();
  });
});
