import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SlideDeckApp from './SlideDeckApp';
import * as api from './api';

vi.mock('./api');

beforeEach(() => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValue({ json: () => Promise.resolve({ enhancementAvailable: true }) });
  api.parseMarkdown.mockResolvedValue([
    { id: 1, title: 'One', content: 'body one', html: '<p>body one</p>', notes: '' },
  ]);
  api.renderMarkdown.mockResolvedValue('<p>rendered</p>');
});

describe('SlideDeckApp', () => {
  test('starts on the input step and moves to preview after parsing', async () => {
    const user = userEvent.setup();
    render(<SlideDeckApp />);

    await user.type(screen.getByRole('textbox'), '# One\nbody one');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByRole('tab', { name: 'One' })).toBeInTheDocument();
    expect(api.parseMarkdown).toHaveBeenCalledWith('# One\nbody one');
  });

  test('preview -> enhance -> export, in order', async () => {
    const user = userEvent.setup();
    render(<SlideDeckApp />);

    await user.type(screen.getByRole('textbox'), '# One');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByRole('tab', { name: 'One' });

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /enhance/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /export/i })).toBeInTheDocument();
  });

  test('Present opens presenter mode on the current slide; Escape returns to preview', async () => {
    const user = userEvent.setup();
    Element.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined);
    render(<SlideDeckApp />);

    await user.type(screen.getByRole('textbox'), '# One');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByRole('tab', { name: 'One' });

    await user.click(screen.getByRole('button', { name: /present/i }));
    expect(screen.getByText('1 / 1')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('tab', { name: 'One' })).toBeInTheDocument());
  });
});
