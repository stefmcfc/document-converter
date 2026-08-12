import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HeadingStyleSelector, { HEADING_STYLES } from './HeadingStyleSelector';

describe('HeadingStyleSelector', () => {
  test('offers every heading style as a radio with the current one checked', () => {
    render(<HeadingStyleSelector headingStyle="plain" onChange={vi.fn()} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(HEADING_STYLES.length);
    expect(screen.getByRole('radio', { name: /plain/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /^shaded(?! \+)/i })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  test('selecting a heading style reports its id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<HeadingStyleSelector headingStyle="plain" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /^lined/i }));
    expect(onChange).toHaveBeenCalledWith('lined');
  });

  // claude/specs/style-step-sheet-layout.md §9 EARS 4.
  test('offers "Shaded + Lined" combining both effects', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<HeadingStyleSelector headingStyle="plain" onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: /shaded \+ lined/i }));
    expect(onChange).toHaveBeenCalledWith('shaded-lined');
  });

  test('all heading styles are disabled while an export is in flight', () => {
    render(<HeadingStyleSelector headingStyle="plain" onChange={vi.fn()} disabled />);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });
});
