import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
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

// Mirrors how main.jsx mounts the app (`/slide-deck/*`), so relative navigation inside
// SlideDeckApp resolves the same way it does in production.
function renderApp(initialPath = '/slide-deck') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/slide-deck/*" element={<SlideDeckApp />} />
      </Routes>
    </MemoryRouter>
  );
}

async function goToFormat(user) {
  await user.type(screen.getByRole('textbox'), '# One\nbody one');
  await user.click(screen.getByRole('button', { name: /continue/i }));
  await screen.findByRole('heading', { name: /choose a format/i });
}

describe('SlideDeckApp', () => {
  test('starts on the input step and moves to format after parsing', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);
    expect(api.parseMarkdown).toHaveBeenCalledWith('# One\nbody one');
  });

  test('input -> format -> style -> edit, in order (EARS 1, 2, 4)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /choose a style/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'One' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /edit & export/i })).toBeInTheDocument();
  });

  test('the style step has no editable textarea (EARS 3)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('the edit step export uses the format/theme chosen earlier, no re-selection (EARS 8)', async () => {
    const user = userEvent.setup();
    api.exportDeck.mockResolvedValue(new Blob(['x']));
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('radio', { name: /html/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    await user.click(screen.getByRole('radio', { name: /dark/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    await user.click(screen.getByRole('button', { name: /^download html$/i }));
    expect(api.exportDeck).toHaveBeenCalledWith(
      expect.any(Array),
      'html',
      'dark',
      expect.any(Boolean)
    );
  });

  test('in-app back link returns to the previous step with state intact (EARS 5)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('radio', { name: /html/i }));

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(
      await screen.findByRole('heading', { name: /slide deck generator/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('# One\nbody one');
  });

  test('a mid-flow route with no content redirects to input (EARS 7)', async () => {
    renderApp('/slide-deck/edit');
    expect(
      await screen.findByRole('heading', { name: /slide deck generator/i })
    ).toBeInTheDocument();
  });

  test('Present opens presenter mode from the style step; Escape returns to style', async () => {
    const user = userEvent.setup();
    Element.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined);
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });

    await user.click(screen.getByRole('button', { name: /present/i }));
    expect(screen.getByText('1 / 1')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /choose a style/i })).toBeInTheDocument()
    );
  });
});
