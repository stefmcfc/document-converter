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

// printStyleOptions ({ fontPreset, colorPalette, headingStyle, pageBreakOnH1 }) is only
// required by the server when format is "docx"/"pdf" — omitted here for format: "html"
// (claude/specs/document-style-options-pdf-docx.md §5).
export async function exportDocument(markdown, format, stylePreset, printStyleOptions) {
  const res = await apiFetch(`${BASE}/export`, {
    method: 'POST',
    body: {
      markdown,
      format,
      stylePreset,
      ...(format === 'html' ? {} : printStyleOptions),
    },
  });
  return res.blob();
}
