import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColorPaletteSelector, { COLOR_PALETTES } from './ColorPaletteSelector';

describe('ColorPaletteSelector', () => {
  test('offers every palette as a radio with the current one checked', () => {
    render(<ColorPaletteSelector colorPalette="default" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(COLOR_PALETTES.length);
    expect(screen.getByRole('radio', { name: /default/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /teal/i })).toHaveAttribute('aria-checked', 'false');
  });

  test('selecting a palette reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPaletteSelector colorPalette="default" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /teal/i }));
    expect(onChange).toHaveBeenCalledWith('teal');
  });

  test('all palettes are disabled while an export is in flight', () => {
    render(<ColorPaletteSelector colorPalette="default" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });
});
