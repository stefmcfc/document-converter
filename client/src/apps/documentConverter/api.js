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

export async function enhanceDocument(markdown, mode) {
  const res = await apiFetch(`${BASE}/enhance`, { method: 'POST', body: { markdown, mode } });
  return (await res.json()).markdown;
}

export async function exportDocument(markdown, format, stylePreset) {
  const res = await apiFetch(`${BASE}/export`, {
    method: 'POST',
    body: { markdown, format, stylePreset },
  });
  return res.blob();
}
