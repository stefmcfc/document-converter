import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ThemeSelector, { THEMES } from './ThemeSelector';

describe('ThemeSelector', () => {
  test('renders a control for every theme and marks the current one selected', () => {
    render(<ThemeSelector theme="dark" onChange={vi.fn()} />);
    for (const theme of THEMES) {
      const control = screen.getByRole('radio', { name: new RegExp(theme, 'i') });
      expect(control).toHaveAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
    }
  });

  test('clicking a theme calls onChange with that theme', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ThemeSelector theme="light" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /gradient/i }));
    expect(onChange).toHaveBeenCalledWith('gradient');
  });
});
