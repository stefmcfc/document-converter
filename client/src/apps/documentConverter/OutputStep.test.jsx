import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OutputStep from './OutputStep';

// claude/specs/document-converter-merge-docx-pdf-flow.md §8 EARS 1.
describe('OutputStep', () => {
  test('offers exactly two output types with the current one checked', () => {
    render(
      <OutputStep
        outputType="document"
        onOutputTypeChange={vi.fn()}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(screen.getByRole('radio', { name: /document/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('radio', { name: /html/i })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting an output type reports it, Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const onOutputTypeChange = vi.fn();
    const onContinue = vi.fn();
    const onBack = vi.fn();
    render(
      <OutputStep
        outputType="document"
        onOutputTypeChange={onOutputTypeChange}
        onBack={onBack}
        onContinue={onContinue}
      />
    );

    await user.click(screen.getByRole('radio', { name: /html/i }));
    expect(onOutputTypeChange).toHaveBeenCalledWith('html');

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
