import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StyleStep from './StyleStep';

describe('StyleStep', () => {
  test('renders a read-only preview with no editable textarea (EARS 3)', () => {
    render(
      <StyleStep
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        html="<h1>Title</h1><p>body text</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(screen.getByText('body text')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('the preview reflects the chosen style preset (EARS 6)', () => {
    const { container, rerender } = render(
      <StyleStep
        stylePreset="formal-report"
        onStylePresetChange={vi.fn()}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'formal-report'
    );

    rerender(
      <StyleStep
        stylePreset="compact-outline"
        onStylePresetChange={vi.fn()}
        html="<p>x</p>"
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />
    );
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'compact-outline'
    );
  });

  test('selecting a style reports it, Continue and Back call their handlers', async () => {
    const user = userEvent.setup();
    const onStylePresetChange = vi.fn();
    const onContinue = vi.fn();
    const onBack = vi.fn();
    render(
      <StyleStep
        stylePreset="formal-report"
        onStylePresetChange={onStylePresetChange}
        html="<p>x</p>"
        onBack={onBack}
        onContinue={onContinue}
      />
    );

    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    expect(onStylePresetChange).toHaveBeenCalledWith('compact-outline');

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(onContinue).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
