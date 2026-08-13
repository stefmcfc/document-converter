import { apiFetch } from '../../shared/apiClient';

const BASE = '/api/documents';

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await apiFetch(`${BASE}/upload`, { method: 'POST', body: form, isForm: true });
  return (await res.json()).markdown;
}

export async function renderMarkdown(markdown) {
  const res = await apiFetch(`${BASE}/render`, { method: 'POST', body: { markdown } });
  return (await res.json()).html;
}

// styleOptions ({ fontPreset, colorPalette, headingStyle, codeBlockStyle, tableStyle,
// pageBreakOnH1, backgroundTheme }) — the first five are required by the server for every
// format now (claude/specs/html-dark-mode-theme.md §2 brought "html" to parity with
// docx/pdf's existing options, superseding document-style-options-pdf-docx.md §5's original
// "docx/pdf only" contract). pageBreakOnH1 stays docx/pdf-only (no on-screen meaning);
// backgroundTheme is html-only (PDF/.docx have no background concept) — each sent only for the
// format it applies to, so the request never carries a meaningless value for the other.
export async function exportDocument(markdown, format, stylePreset, styleOptions) {
  const { pageBreakOnH1, backgroundTheme, ...presetFields } = styleOptions;
  const res = await apiFetch(`${BASE}/export`, {
    method: 'POST',
    body: {
      markdown,
      format,
      stylePreset,
      ...presetFields,
      ...(format === 'html' ? { backgroundTheme } : { pageBreakOnH1 }),
    },
  });
  return res.blob();
}
