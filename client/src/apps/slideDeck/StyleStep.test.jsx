import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleStep from './StyleStep';

const slides = [
  { id: 1, title: 'One', content: 'body one', html: '<p>body one</p>', notes: '' },
  { id: 2, title: 'Two', content: 'body two', html: '<p>body two</p>', notes: '' },
];

function setup(overrides = {}) {
  const props = {
    slides,
    theme: 'light',
    onThemeChange: vi.fn(),
    onPresent: vi.fn(),
    onBack: vi.fn(),
    onContinue: vi.fn(),
    ...overrides,
  };
  render(<StyleStep {...props} />);
  return props;
}

describe('StyleStep', () => {
  test('shows the first slide selected by default, no editable textarea (EARS 3)', () => {
    setup();
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('switching tabs shows the other slide preview', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
  });

  test('selecting a theme reports it', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('radio', { name: /dark/i }));
    expect(props.onThemeChange).toHaveBeenCalledWith('dark');
  });

  test('Present starts at the currently selected slide; Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    await user.click(screen.getByRole('button', { name: /present/i }));
    expect(props.onPresent).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(props.onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(props.onBack).toHaveBeenCalled();
  });
});
