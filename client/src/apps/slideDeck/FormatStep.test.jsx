import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormatStep from './FormatStep';

function setup(overrides = {}) {
  const props = {
    format: 'pdf',
    onFormatChange: vi.fn(),
    includeNotesPref: false,
    onIncludeNotesPrefChange: vi.fn(),
    onBack: vi.fn(),
    onContinue: vi.fn(),
    ...overrides,
  };
  render(<FormatStep {...props} />);
  return props;
}

describe('FormatStep', () => {
  test('offers exactly two formats with the current one checked', () => {
    setup();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(screen.getByRole('radio', { name: /pdf/i })).toHaveAttribute('aria-checked', 'true');
  });

  test('the notes checkbox is a forward-looking preference, never disabled', () => {
    setup();
    expect(screen.getByRole('checkbox', { name: /speaker notes/i })).toBeEnabled();
  });

  test('selecting format/notes reports them, Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const props = setup();

    await user.click(screen.getByRole('radio', { name: /html/i }));
    expect(props.onFormatChange).toHaveBeenCalledWith('html');

    await user.click(screen.getByRole('checkbox', { name: /speaker notes/i }));
    expect(props.onIncludeNotesPrefChange).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(props.onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(props.onBack).toHaveBeenCalled();
  });
});
