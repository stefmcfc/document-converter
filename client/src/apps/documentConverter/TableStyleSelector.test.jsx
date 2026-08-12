import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TableStyleSelector, { TABLE_STYLES } from './TableStyleSelector';

describe('TableStyleSelector', () => {
  test('offers every table style as a radio with the current one checked', () => {
    render(<TableStyleSelector tableStyle="palette" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(TABLE_STYLES.length);
    expect(screen.getByRole('radio', { name: /^palette/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('radio', { name: /black/i })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting a style reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TableStyleSelector tableStyle="palette" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /black/i }));
    expect(onChange).toHaveBeenCalledWith('black');
  });

  test('all options are disabled while an export is in flight', () => {
    render(<TableStyleSelector tableStyle="palette" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });
});
