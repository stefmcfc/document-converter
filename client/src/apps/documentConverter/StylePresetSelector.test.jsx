import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StylePresetSelector, { STYLE_PRESETS } from './StylePresetSelector';

describe('StylePresetSelector', () => {
  test('offers every preset as a radio with the current one checked', () => {
    render(<StylePresetSelector stylePreset="formal-report" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(STYLE_PRESETS.length);
    expect(screen.getByRole('radio', { name: /formal report/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('radio', { name: /compact outline/i })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  test('selecting a preset reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StylePresetSelector stylePreset="formal-report" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    expect(onChange).toHaveBeenCalledWith('compact-outline');
  });

  test('all presets are disabled while an export is in flight', () => {
    render(<StylePresetSelector stylePreset="formal-report" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });

  // claude/specs/style-step-sheet-layout.md §9 EARS 2 — font is FontPresetSelector's job now.
  test('descriptions do not mention font (claude/specs/style-step-sheet-layout.md EARS 2)', () => {
    for (const preset of STYLE_PRESETS) {
      expect(preset.desc.toLowerCase()).not.toMatch(/serif|sans/);
    }
  });
});
