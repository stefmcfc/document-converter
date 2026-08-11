import { describe, test, expect, vi, afterEach } from 'vitest';
import * as apiClientModule from '../../shared/apiClient';
import { uploadFile, renderMarkdown, enhanceDocument, exportDocument } from './api';

afterEach(() => {
  vi.restoreAllMocks();
});

function mockApiFetch(jsonOrBlob) {
  return vi.spyOn(apiClientModule, 'apiFetch').mockResolvedValue({
    json: () => Promise.resolve(jsonOrBlob),
    blob: () => Promise.resolve(jsonOrBlob),
  });
}

describe('document converter api', () => {
  test('uploadFile posts a FormData with the file and returns the markdown', async () => {
    const spy = mockApiFetch({ markdown: '# Doc' });
    const file = new File(['# Doc'], 'doc.md', { type: 'text/markdown' });
    const result = await uploadFile(file);
    expect(result).toBe('# Doc');
    const [path, options] = spy.mock.calls[0];
    expect(path).toBe('/api/documents/upload');
    expect(options.isForm).toBe(true);
    expect(options.body.get('file')).toBe(file);
  });

  test('renderMarkdown returns rendered html', async () => {
    const spy = mockApiFetch({ html: '<p>doc</p>' });
    const result = await renderMarkdown('doc');
    expect(result).toBe('<p>doc</p>');
    expect(spy.mock.calls[0]).toEqual([
      '/api/documents/render',
      { method: 'POST', body: { markdown: 'doc' } },
    ]);
  });

  test('enhanceDocument posts markdown and mode, returns the rewritten markdown', async () => {
    const spy = mockApiFetch({ markdown: '# Better doc' });
    const result = await enhanceDocument('# Doc', 'improve');
    expect(result).toBe('# Better doc');
    expect(spy.mock.calls[0][1].body).toEqual({ markdown: '# Doc', mode: 'improve' });
  });

  test('exportDocument posts export options and returns a blob', async () => {
    const blob = new Blob(['docx-bytes']);
    const spy = mockApiFetch(blob);
    const result = await exportDocument('# Doc', 'docx', 'formal-report');
    expect(result).toBe(blob);
    expect(spy.mock.calls[0]).toEqual([
      '/api/documents/export',
      { method: 'POST', body: { markdown: '# Doc', format: 'docx', stylePreset: 'formal-report' } },
    ]);
  });
});
