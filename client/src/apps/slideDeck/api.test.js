import { describe, test, expect, vi, afterEach } from 'vitest';
import * as apiClientModule from '../../shared/apiClient';
import { uploadFile, parseMarkdown, renderMarkdown, enhanceSlides, exportDeck } from './api';

afterEach(() => {
  vi.restoreAllMocks();
});

function mockApiFetch(jsonOrBlob) {
  return vi.spyOn(apiClientModule, 'apiFetch').mockResolvedValue({
    json: () => Promise.resolve(jsonOrBlob),
    blob: () => Promise.resolve(jsonOrBlob),
  });
}

describe('slide deck api', () => {
  test('uploadFile posts a FormData with the file and returns the markdown', async () => {
    const spy = mockApiFetch({ markdown: '# Hi' });
    const file = new File(['# Hi'], 'deck.md', { type: 'text/markdown' });
    const result = await uploadFile(file);
    expect(result).toBe('# Hi');
    const [path, options] = spy.mock.calls[0];
    expect(path).toBe('/api/slide-deck/upload');
    expect(options.isForm).toBe(true);
    expect(options.body.get('file')).toBe(file);
  });

  test('parseMarkdown posts the markdown and returns slides', async () => {
    const slides = [{ id: 1, content: 'a' }];
    const spy = mockApiFetch({ slides });
    const result = await parseMarkdown('# Hi');
    expect(result).toBe(slides);
    expect(spy.mock.calls[0]).toEqual([
      '/api/slide-deck/parse',
      { method: 'POST', body: { markdown: '# Hi' } },
    ]);
  });

  test('renderMarkdown returns rendered html', async () => {
    mockApiFetch({ html: '<p>hi</p>' });
    const result = await renderMarkdown('hi');
    expect(result).toBe('<p>hi</p>');
  });

  test('enhanceSlides posts slides and mode, returns enhanced slides', async () => {
    const slides = [{ id: 1, content: 'better' }];
    const spy = mockApiFetch({ slides });
    const result = await enhanceSlides([{ id: 1, content: 'a' }], 'improve');
    expect(result).toBe(slides);
    expect(spy.mock.calls[0][1].body.mode).toBe('improve');
  });

  test('exportDeck posts export options and returns a blob', async () => {
    const blob = new Blob(['pdf-bytes']);
    const spy = mockApiFetch(blob);
    const result = await exportDeck([{ id: 1, content: 'a' }], 'pdf', 'dark', true);
    expect(result).toBe(blob);
    expect(spy.mock.calls[0][1].body).toEqual({
      slides: [{ id: 1, content: 'a' }],
      format: 'pdf',
      theme: 'dark',
      includeNotes: true,
    });
  });
});
