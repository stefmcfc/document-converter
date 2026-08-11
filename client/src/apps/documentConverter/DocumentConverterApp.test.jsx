import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import DocumentConverterApp from './DocumentConverterApp';
import * as api from './api';

vi.mock('./api');

beforeEach(() => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValue({ json: () => Promise.resolve({ enhancementAvailable: true }) });
  api.renderMarkdown.mockResolvedValue('<h1>Doc</h1><p>rendered body</p>');
});

// Mirrors how main.jsx mounts the app (`/document-converter/*`), so relative navigation
// inside DocumentConverterApp resolves the same way it does in production.
function renderApp(initialPath = '/document-converter') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/document-converter/*" element={<DocumentConverterApp />} />
      </Routes>
    </MemoryRouter>
  );
}

async function goToFormat(user) {
  await user.type(screen.getByRole('textbox'), '# Doc');
  await user.click(screen.getByRole('button', { name: /^continue$/i }));
  await screen.findByRole('heading', { name: /choose a format/i });
}

describe('DocumentConverterApp', () => {
  test('input -> format -> style -> edit, in order (EARS 1, 2, 4)', async () => {
    const user = userEvent.setup();
    renderApp();

    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /choose a style/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /edit & export/i })).toBeInTheDocument();
  });

  test('choosing a style updates the preview to reflect it (EARS 6)', async () => {
    const user = userEvent.setup();
    const { container } = renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });

    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'formal-report'
    );
    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    expect(container.querySelector('.document-preview')).toHaveAttribute(
      'data-style-preset',
      'compact-outline'
    );
  });

  test('the style step has no editable textarea (EARS 3)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('in-app back link returns to the previous step with state intact (EARS 5)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('radio', { name: /word/i }));

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(await screen.findByRole('heading', { name: /document converter/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('# Doc');
  });

  test('the edit step export uses the format/style chosen earlier, no re-selection (EARS 8)', async () => {
    const user = userEvent.setup();
    api.exportDocument.mockResolvedValue(new Blob(['x']));
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('radio', { name: /word/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    await user.click(screen.getByRole('button', { name: /^download word$/i }));
    expect(api.exportDocument).toHaveBeenCalledWith('# Doc', 'docx', 'compact-outline');
  });

  test('a mid-flow route with no content redirects to input (EARS 7)', async () => {
    renderApp('/document-converter/edit');
    expect(await screen.findByRole('heading', { name: /document converter/i })).toBeInTheDocument();
  });

  test('enhance/revert on the edit step still works (EARS 10 — unchanged behavior)', async () => {
    const user = userEvent.setup();
    api.enhanceDocument.mockResolvedValue('# Doc improved');
    renderApp();
    await goToFormat(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    api.renderMarkdown.mockResolvedValue('<h1>Doc improved</h1>');
    await user.click(screen.getByRole('button', { name: /improve wording/i }));
    expect(await screen.findByRole('button', { name: /revert all \(1\)/i })).toBeInTheDocument();
    expect(api.enhanceDocument).toHaveBeenCalledWith('# Doc', 'improve');
  });
});
