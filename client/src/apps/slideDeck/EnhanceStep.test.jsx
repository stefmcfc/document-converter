import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EnhanceStep from './EnhanceStep';

const slides = [{ id: 1, title: 'One', content: 'body', html: '<p>body</p>', notes: '' }];

function setup(overrides = {}) {
  const props = {
    slides,
    onSlidesChange: vi.fn(),
    onEnhance: vi.fn().mockResolvedValue([{ ...slides[0], content: 'better body' }]),
    onContinue: vi.fn(),
    enhancementAvailable: true,
    ...overrides,
  };
  const view = render(<EnhanceStep {...props} />);
  return { ...props, ...view };
}

describe('EnhanceStep', () => {
  test('shows a notice instead of controls when enhancement is unavailable', () => {
    setup({ enhancementAvailable: false });
    expect(screen.getByText(/unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /improve/i })).not.toBeInTheDocument();
  });

  test('clicking a mode calls onEnhance and applies the result via onSlidesChange', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /improve wording/i }));
    expect(props.onEnhance).toHaveBeenCalledWith(slides, 'improve');
    expect(props.onSlidesChange).toHaveBeenCalledWith([{ ...slides[0], content: 'better body' }]);
  });

  test('a Revert button appears after enhancing and restores the original slide', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /improve wording/i }));

    await user.click(screen.getByRole('button', { name: /^revert$/i }));
    const revertedCall = props.onSlidesChange.mock.calls.at(-1)[0];
    expect(revertedCall).toEqual(slides);
  });

  test('Revert all restores every changed slide and clears the count', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /improve wording/i }));

    await user.click(screen.getByRole('button', { name: /revert all/i }));
    const revertedCall = props.onSlidesChange.mock.calls.at(-1)[0];
    expect(revertedCall).toEqual(slides);
    expect(screen.queryByRole('button', { name: /revert all/i })).not.toBeInTheDocument();
  });

  test('shows an error message when onEnhance rejects', async () => {
    const user = userEvent.setup();
    setup({ onEnhance: vi.fn().mockRejectedValue(new Error('AI enhancement failed.')) });
    await user.click(screen.getByRole('button', { name: /improve wording/i }));
    expect(await screen.findByText('AI enhancement failed.')).toBeInTheDocument();
  });

  test('Continue calls onContinue', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(props.onContinue).toHaveBeenCalled();
  });
});
