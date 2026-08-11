import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FontPresetSelector, { FONT_PRESETS } from './FontPresetSelector';

describe('FontPresetSelector', () => {
  test('offers every font preset as a radio with the current one checked', () => {
    render(<FontPresetSelector fontPreset="system-sans" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(FONT_PRESETS.length);
    expect(screen.getByRole('radio', { name: /system sans/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('radio', { name: /classic serif/i })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  test('selecting a font reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FontPresetSelector fontPreset="system-sans" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /classic serif/i }));
    expect(onChange).toHaveBeenCalledWith('classic-serif');
  });

  test('all fonts are disabled while an export is in flight', () => {
    render(<FontPresetSelector fontPreset="system-sans" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });

  // claude/specs/style-step-sheet-layout.md §9 EARS 3.
  test('each option previews itself in its own font family', () => {
    render(<FontPresetSelector fontPreset="system-sans" onChange={vi.fn()} />);
    const classicSerif = FONT_PRESETS.find((preset) => preset.value === 'classic-serif');
    expect(screen.getByText('Classic Serif')).toHaveStyle({
      fontFamily: classicSerif.fontFamily,
    });
  });
});
