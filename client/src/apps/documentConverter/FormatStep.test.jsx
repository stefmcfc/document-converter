import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormatStep from './FormatStep';

describe('FormatStep', () => {
  test('offers exactly three formats with the current one checked', () => {
    render(
      <FormatStep format="pdf" onFormatChange={vi.fn()} onBack={vi.fn()} onContinue={vi.fn()} />
    );
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(screen.getByRole('radio', { name: /pdf/i })).toHaveAttribute('aria-checked', 'true');
  });

  test('selecting a format reports it, Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const onFormatChange = vi.fn();
    const onContinue = vi.fn();
    const onBack = vi.fn();
    render(
      <FormatStep
        format="pdf"
        onFormatChange={onFormatChange}
        onBack={onBack}
        onContinue={onContinue}
      />
    );

    await user.click(screen.getByRole('radio', { name: /word/i }));
    expect(onFormatChange).toHaveBeenCalledWith('docx');

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
