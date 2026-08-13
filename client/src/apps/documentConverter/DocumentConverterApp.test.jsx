import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import DocumentConverterApp from './DocumentConverterApp';
import * as api from './api';

vi.mock('./api');

beforeEach(() => {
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

async function goToOutput(user) {
  await user.type(screen.getByRole('textbox'), '# Doc');
  await user.click(screen.getByRole('button', { name: /^continue$/i }));
  await screen.findByRole('heading', { name: /choose an output/i });
}

describe('DocumentConverterApp', () => {
  test('input -> output -> style -> edit, in order (EARS 1, 2, 4)', async () => {
    const user = userEvent.setup();
    renderApp();

    await goToOutput(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /choose a style/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /edit & export/i })).toBeInTheDocument();
  });

  test('choosing a style updates the preview to reflect it (EARS 6)', async () => {
    const user = userEvent.setup();
    const { container } = renderApp();
    await goToOutput(user);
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
    await goToOutput(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('in-app back link returns to the previous step with state intact (EARS 5)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToOutput(user);
    await user.click(screen.getByRole('radio', { name: /^html/i }));

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(await screen.findByRole('heading', { name: /document converter/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('# Doc');
  });

  // claude/specs/document-converter-merge-docx-pdf-flow.md §8 EARS 4: the concrete format is
  // decided at the download click in step 4, not at step 2 — this test deliberately never
  // touches the output step's radiogroup (the default "document" bucket covers both).
  test('the edit step defers PDF vs Word to the download click, no earlier re-selection (EARS 4, 8)', async () => {
    const user = userEvent.setup();
    api.exportDocument.mockResolvedValue(new Blob(['x']));
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApp();
    await goToOutput(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    await user.click(screen.getByRole('radio', { name: /compact outline/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    await user.click(screen.getByRole('button', { name: /^download word$/i }));
    expect(api.exportDocument).toHaveBeenCalledWith('# Doc', 'docx', 'compact-outline', {
      fontPreset: 'system-sans',
      colorPalette: 'default',
      codeBlockStyle: 'palette',
      tableStyle: 'palette',
      headingStyle: 'plain',
      pageBreakOnH1: false,
      backgroundTheme: 'light',
    });
  });

  test('a mid-flow route with no content redirects to input (EARS 7)', async () => {
    renderApp('/document-converter/edit');
    expect(await screen.findByRole('heading', { name: /document converter/i })).toBeInTheDocument();
  });

  // --- claude/specs/document-converter-merge-docx-pdf-flow.md §8 EARS 2, 3; superseded by
  // claude/specs/html-dark-mode-theme.md §2/§10 EARS 10-11 — font now shows for every
  // outputType, Page Breaks vs. Theme is the actual differentiator now. ---

  test('outputType document shows Page Breaks, not Theme; html shows Theme, not Page Breaks (EARS 2, 3)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToOutput(user);
    // "Document" is the default — no radio click needed to exercise EARS 2.
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Page Breaks', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Theme' })).toBeNull();

    await user.click(screen.getByRole('button', { name: /back/i }));
    await user.click(screen.getByRole('radio', { name: /^html/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    expect(screen.getByRole('radiogroup', { name: /document font/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Theme', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Page Breaks' })).toBeNull();
  });

  test('selecting a font/palette/heading-style/page-break option carries through to export', async () => {
    const user = userEvent.setup();
    api.exportDocument.mockResolvedValue(new Blob(['x']));
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApp();
    await goToOutput(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });

    await user.click(screen.getByRole('radio', { name: /classic serif/i }));
    await user.click(screen.getByRole('radio', { name: /teal/i }));
    await user.click(screen.getByRole('radio', { name: /^shaded(?! \+)/i }));
    await user.click(
      screen.getByRole('checkbox', { name: /start a new page at each top-level heading/i })
    );
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    await user.click(screen.getByRole('button', { name: /^download pdf$/i }));
    expect(api.exportDocument).toHaveBeenCalledWith('# Doc', 'pdf', 'formal-report', {
      fontPreset: 'classic-serif',
      colorPalette: 'teal',
      codeBlockStyle: 'palette',
      tableStyle: 'palette',
      headingStyle: 'shaded',
      pageBreakOnH1: true,
      backgroundTheme: 'light',
    });
  });

  test('selecting a background theme (html) carries through to export', async () => {
    const user = userEvent.setup();
    api.exportDocument.mockResolvedValue(new Blob(['x']));
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    renderApp();
    await goToOutput(user);
    await user.click(screen.getByRole('radio', { name: /^html/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });

    await user.click(screen.getByRole('radio', { name: /^dark/i }));
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    await user.click(screen.getByRole('button', { name: /^download html$/i }));
    expect(api.exportDocument).toHaveBeenCalledWith(
      '# Doc',
      'html',
      'formal-report',
      expect.objectContaining({ backgroundTheme: 'dark' })
    );
  });

  test('the edit step has no AI enhancement controls (removed per claude/specs/remove-document-converter-ai-enhancement.md)', async () => {
    const user = userEvent.setup();
    renderApp();
    await goToOutput(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /choose a style/i });
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /edit & export/i });

    expect(screen.queryByRole('button', { name: /improve wording/i })).toBeNull();
  });
});
