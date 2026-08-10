import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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

async function goToPreview(user) {
  await user.type(screen.getByRole('textbox'), '# Doc');
  await user.click(screen.getByRole('button', { name: /continue/i }));
  await screen.findByRole('heading', { name: /preview/i });
}

describe('DocumentConverterApp', () => {
  test('starts on the input step and previews the whole rendered document (EARS 15)', async () => {
    const user = userEvent.setup();
    const { container } = render(<DocumentConverterApp />);

    await goToPreview(user);

    expect(api.renderMarkdown).toHaveBeenCalledWith('# Doc');
    expect(container.querySelector('.document-preview').innerHTML).toContain('rendered body');
    expect(container.querySelector('[role="tablist"]')).toBeNull(); // no slide tabs
  });

  test('preview -> enhance -> export, in order', async () => {
    const user = userEvent.setup();
    render(<DocumentConverterApp />);

    await goToPreview(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /enhance/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(await screen.findByRole('heading', { name: /export/i })).toBeInTheDocument();
  });

  test('enhancing updates the document and offers a revert that restores it (EARS 16)', async () => {
    const user = userEvent.setup();
    api.enhanceDocument.mockResolvedValue('# Doc improved');
    render(<DocumentConverterApp />);

    await goToPreview(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /enhance/i });

    api.renderMarkdown.mockResolvedValue('<h1>Doc improved</h1>');
    await user.click(screen.getByRole('button', { name: /improve wording/i }));

    expect(api.enhanceDocument).toHaveBeenCalledWith('# Doc', 'improve');
    const revert = await screen.findByRole('button', { name: /revert all \(1\)/i });

    const { container } = { container: document.body };
    expect(container.querySelector('.document-preview').innerHTML).toContain('Doc improved');

    await user.click(revert);
    expect(container.querySelector('.document-preview').innerHTML).toContain('rendered body');
    expect(screen.queryByRole('button', { name: /revert/i })).toBeNull();
  });

  test('the enhance step offers improve and expand only — no notes mode', async () => {
    const user = userEvent.setup();
    render(<DocumentConverterApp />);

    await goToPreview(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /enhance/i });

    expect(screen.getByRole('button', { name: /improve wording/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /expand sections/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /notes/i })).toBeNull();
  });

  test('shows the unavailable notice instead of controls when enhancement is off (EARS 18)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue({ json: () => Promise.resolve({ enhancementAvailable: false }) });
    const user = userEvent.setup();
    render(<DocumentConverterApp />);

    await goToPreview(user);
    await user.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('heading', { name: /enhance/i });

    expect(screen.getByText(/enhancement is unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /improve wording/i })).toBeNull();
  });

  test('editing the markdown on the preview step re-renders on blur', async () => {
    const user = userEvent.setup();
    render(<DocumentConverterApp />);

    await goToPreview(user);
    api.renderMarkdown.mockResolvedValue('<h1>Edited</h1>');

    const textarea = screen.getByRole('textbox');
    await user.clear(textarea);
    await user.type(textarea, '# Edited');
    await user.tab(); // blur triggers re-render

    expect(api.renderMarkdown).toHaveBeenLastCalledWith('# Edited');
  });
});
