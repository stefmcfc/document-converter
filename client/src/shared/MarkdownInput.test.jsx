import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MarkdownInput from './MarkdownInput';

describe('MarkdownInput', () => {
  test('typing text and continuing calls onContinue with the markdown', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(<MarkdownInput onContinue={onContinue} onUploadFile={vi.fn()} />);

    await user.type(screen.getByRole('textbox'), '# Hello');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(onContinue).toHaveBeenCalledWith('# Hello');
  });

  // claude/specs/stages/15-edit-step-ux-polish.md — onContinue awaits an API call before
  // navigating; the button should reflect that instead of looking unresponsive.
  test('while onContinue is pending, the button disables and relabels to Continuing…', async () => {
    const user = userEvent.setup();
    let resolveContinue;
    const onContinue = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveContinue = resolve;
        })
    );
    render(<MarkdownInput onContinue={onContinue} onUploadFile={vi.fn()} />);

    await user.type(screen.getByRole('textbox'), '# Hello');
    await user.click(screen.getByRole('button', { name: /^continue$/i }));

    const pendingButton = screen.getByRole('button', { name: /continuing/i });
    expect(pendingButton).toBeDisabled();

    resolveContinue();
    expect(await screen.findByRole('button', { name: /^continue$/i })).not.toBeDisabled();
  });

  test('continuing with empty input shows an error and does not call onContinue', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(<MarkdownInput onContinue={onContinue} onUploadFile={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(onContinue).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  test('uploading a file populates the textarea from onUploadFile', async () => {
    const user = userEvent.setup();
    const onUploadFile = vi.fn().mockResolvedValue('# Uploaded content');
    render(<MarkdownInput onContinue={vi.fn()} onUploadFile={onUploadFile} />);

    const file = new File(['# Uploaded content'], 'deck.md', { type: 'text/markdown' });
    await user.upload(screen.getByLabelText(/upload/i), file);

    expect(onUploadFile).toHaveBeenCalledWith(file);
    expect(await screen.findByDisplayValue('# Uploaded content')).toBeInTheDocument();
  });

  test('a failed upload shows the error message instead of throwing', async () => {
    const user = userEvent.setup();
    // A valid .md file that still fails server-side (e.g. empty file) — not a mismatched
    // extension, since user-event enforces the input's `accept` attribute and won't attach
    // a file that wouldn't be selectable in a real file picker.
    const onUploadFile = vi.fn().mockRejectedValue(new Error('The uploaded file is empty.'));
    render(<MarkdownInput onContinue={vi.fn()} onUploadFile={onUploadFile} />);

    const file = new File([''], 'empty.md', { type: 'text/markdown' });
    await user.upload(screen.getByLabelText(/upload/i), file);

    expect(await screen.findByText('The uploaded file is empty.')).toBeInTheDocument();
  });
});
