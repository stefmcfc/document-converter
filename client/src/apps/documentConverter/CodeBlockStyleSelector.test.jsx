import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CodeBlockStyleSelector, { CODE_BLOCK_STYLES } from './CodeBlockStyleSelector';

describe('CodeBlockStyleSelector', () => {
  test('offers every code block style as a radio with the current one checked', () => {
    render(<CodeBlockStyleSelector codeBlockStyle="palette" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(CODE_BLOCK_STYLES.length);
    expect(screen.getByRole('radio', { name: /^palette/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('radio', { name: /^grey/i })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting a style reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CodeBlockStyleSelector codeBlockStyle="palette" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /^grey/i }));
    expect(onChange).toHaveBeenCalledWith('grey');
  });

  test('all options are disabled while an export is in flight', () => {
    render(<CodeBlockStyleSelector codeBlockStyle="palette" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });
});
