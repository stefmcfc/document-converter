import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EnhanceControls from './EnhanceControls';

const modes = [
  { value: 'improve', label: 'Improve wording' },
  { value: 'expand', label: 'Expand bullets' },
];

describe('EnhanceControls', () => {
  test('renders one button per mode and calls onEnhance with its value', async () => {
    const user = userEvent.setup();
    const onEnhance = vi.fn();
    render(<EnhanceControls modes={modes} onEnhance={onEnhance} revertibleCount={0} busy={null} />);

    await user.click(screen.getByRole('button', { name: 'Improve wording' }));
    expect(onEnhance).toHaveBeenCalledWith('improve');
  });

  test('does not show a revert-all button when nothing is revertible', () => {
    render(<EnhanceControls modes={modes} onEnhance={vi.fn()} revertibleCount={0} busy={null} />);
    expect(screen.queryByText(/revert all/i)).not.toBeInTheDocument();
  });

  test('shows and wires up revert-all when there is something to revert', async () => {
    const user = userEvent.setup();
    const onRevertAll = vi.fn();
    render(
      <EnhanceControls
        modes={modes}
        onEnhance={vi.fn()}
        onRevertAll={onRevertAll}
        revertibleCount={2}
        busy={null}
      />
    );

    const button = screen.getByRole('button', { name: /revert all \(2\)/i });
    await user.click(button);
    expect(onRevertAll).toHaveBeenCalled();
  });

  test('disables mode buttons while busy, and shows a working label on the active one', () => {
    render(
      <EnhanceControls modes={modes} onEnhance={vi.fn()} revertibleCount={0} busy="improve" />
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.every((button) => button.disabled)).toBe(true);
    expect(screen.getByRole('button', { name: /working/i })).toBeInTheDocument();
  });
});
