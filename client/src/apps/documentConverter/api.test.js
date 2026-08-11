import { describe, test, expect, vi, afterEach } from 'vitest';
import * as apiClientModule from '../../shared/apiClient';
import { uploadFile, renderMarkdown, exportDocument } from './api';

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

  test('exportDocument posts print-style options for format=docx', async () => {
    const blob = new Blob(['docx-bytes']);
    const spy = mockApiFetch(blob);
    const printStyleOptions = {
      fontPreset: 'classic-serif',
      colorPalette: 'teal',
      headingStyle: 'shaded',
      pageBreakOnH1: true,
    };
    const result = await exportDocument('# Doc', 'docx', 'formal-report', printStyleOptions);
    expect(result).toBe(blob);
    expect(spy.mock.calls[0]).toEqual([
      '/api/documents/export',
      {
        method: 'POST',
        body: {
          markdown: '# Doc',
          format: 'docx',
          stylePreset: 'formal-report',
          ...printStyleOptions,
        },
      },
    ]);
  });

  test('exportDocument omits print-style options for format=html (claude/specs/document-style-options-pdf-docx.md §5)', async () => {
    const blob = new Blob(['html-bytes']);
    const spy = mockApiFetch(blob);
    await exportDocument('# Doc', 'html', 'formal-report', {
      fontPreset: 'classic-serif',
      colorPalette: 'teal',
      headingStyle: 'shaded',
      pageBreakOnH1: true,
    });
    expect(spy.mock.calls[0]).toEqual([
      '/api/documents/export',
      { method: 'POST', body: { markdown: '# Doc', format: 'html', stylePreset: 'formal-report' } },
    ]);
  });
});
