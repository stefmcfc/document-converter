import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleLayoutToggle from './StyleLayoutToggle';
import { LAYOUTS } from './styleLayoutPreference';

describe('StyleLayoutToggle', () => {
  test('offers Classic and Sheet with the current one checked', () => {
    render(<StyleLayoutToggle layout={LAYOUTS.CLASSIC} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Classic' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Sheet' })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting a layout reports it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StyleLayoutToggle layout={LAYOUTS.CLASSIC} onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: 'Sheet' }));
    expect(onChange).toHaveBeenCalledWith(LAYOUTS.SHEET);
  });
});
