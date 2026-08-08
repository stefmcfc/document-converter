import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PreviewStep from './PreviewStep';

const slides = [
  { id: 1, title: 'One', content: 'body one', html: '<p>body one</p>', notes: '' },
  { id: 2, title: 'Two', content: 'body two', html: '<p>body two</p>', notes: '' },
];

function setup(overrides = {}) {
  const props = {
    slides,
    onSlidesChange: vi.fn(),
    theme: 'light',
    onThemeChange: vi.fn(),
    onRenderMarkdown: vi.fn().mockResolvedValue('<p>rendered</p>'),
    onContinue: vi.fn(),
    onPresent: vi.fn(),
    ...overrides,
  };
  render(<PreviewStep {...props} />);
  return props;
}

describe('PreviewStep', () => {
  test('shows the first slide selected by default', () => {
    setup();
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText(/slide content/i)).toHaveValue('body one');
  });

  test('switching tabs shows the other slide content', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByLabelText(/slide content/i)).toHaveValue('body two');
  });

  test('editing content updates it immediately via onSlidesChange', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.type(screen.getByLabelText(/slide content/i), '!');
    const lastCall = props.onSlidesChange.mock.calls.at(-1)[0];
    expect(lastCall.find((s) => s.id === 1).content).toBe('body one!');
  });

  test('blurring the textarea re-renders html via onRenderMarkdown', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByLabelText(/slide content/i));
    await user.tab();
    expect(props.onRenderMarkdown).toHaveBeenCalled();
  });

  test('selecting a theme calls onThemeChange', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('radio', { name: /dark/i }));
    expect(props.onThemeChange).toHaveBeenCalledWith('dark');
  });

  test('Present starts at the currently selected slide, Continue calls its handler', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    await user.click(screen.getByRole('button', { name: /present/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(props.onPresent).toHaveBeenCalledWith(2);
    expect(props.onContinue).toHaveBeenCalled();
  });
});
