import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleSheet from './StyleSheet';

describe('StyleSheet', () => {
  test('renders nothing when closed', () => {
    const { container } = render(
      <StyleSheet open={false} onClose={vi.fn()} title="Customize style">
        <p>content</p>
      </StyleSheet>
    );
    expect(container).toBeEmptyDOMElement();
  });

  test('renders its children as a dialog when open', () => {
    render(
      <StyleSheet open onClose={vi.fn()} title="Customize style">
        <p>content</p>
      </StyleSheet>
    );
    expect(screen.getByRole('dialog', { name: 'Customize style' })).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  // claude/specs/style-step-sheet-layout.md §9 EARS 9.
  test('closes on the × button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <StyleSheet open onClose={onClose} title="Customize style">
        <p>content</p>
      </StyleSheet>
    );
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });

  test('closes on a backdrop click, but not on a click inside the sheet', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(
      <StyleSheet open onClose={onClose} title="Customize style">
        <p>content</p>
      </StyleSheet>
    );
    await user.click(screen.getByText('content'));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(container.querySelector('.style-sheet-backdrop'));
    expect(onClose).toHaveBeenCalled();
  });

  test('closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <StyleSheet open onClose={onClose} title="Customize style">
        <p>content</p>
      </StyleSheet>
    );
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
