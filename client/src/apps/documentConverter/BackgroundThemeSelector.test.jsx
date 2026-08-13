import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BackgroundThemeSelector, { BACKGROUND_THEMES } from './BackgroundThemeSelector';

describe('BackgroundThemeSelector', () => {
  test('offers every background theme as a radio with the current one checked', () => {
    render(<BackgroundThemeSelector backgroundTheme="light" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(BACKGROUND_THEMES.length);
    expect(screen.getByRole('radio', { name: /^light/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /^dark/i })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting a background theme reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BackgroundThemeSelector backgroundTheme="light" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /^system auto/i }));
    expect(onChange).toHaveBeenCalledWith('system-auto');
  });

  test('all background themes are disabled while an export is in flight', () => {
    render(<BackgroundThemeSelector backgroundTheme="light" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });
});
