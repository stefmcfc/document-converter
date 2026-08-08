import { apiFetch } from '../../shared/apiClient';

const BASE = '/api/slide-deck';

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await apiFetch(`${BASE}/upload`, { method: 'POST', body: form, isForm: true });
  return (await res.json()).markdown;
}

export async function parseMarkdown(markdown) {
  const res = await apiFetch(`${BASE}/parse`, { method: 'POST', body: { markdown } });
  return (await res.json()).slides;
}

export async function renderMarkdown(markdown) {
  const res = await apiFetch(`${BASE}/render`, { method: 'POST', body: { markdown } });
  return (await res.json()).html;
}

export async function enhanceSlides(slides, mode) {
  const res = await apiFetch(`${BASE}/enhance`, { method: 'POST', body: { slides, mode } });
  return (await res.json()).slides;
}

export async function exportDeck(slides, format, theme, includeNotes) {
  const res = await apiFetch(`${BASE}/export`, {
    method: 'POST',
    body: { slides, format, theme, includeNotes },
  });
  return res.blob();
}
