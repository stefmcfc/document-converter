import { describe, test, expect, vi, afterEach } from 'vitest';
import { apiFetch } from './apiClient';

afterEach(() => {
  vi.restoreAllMocks();
});

function mockFetchOnce(response) {
  globalThis.fetch = vi.fn().mockResolvedValue(response);
}

describe('apiFetch', () => {
  test('sends a JSON body with the correct content type', async () => {
    mockFetchOnce({ ok: true, status: 200 });
    await apiFetch('/api/thing', { method: 'POST', body: { a: 1 } });
    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe('/api/thing');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.body).toBe(JSON.stringify({ a: 1 }));
  });

  test('sends FormData as-is without setting a JSON content type', async () => {
    mockFetchOnce({ ok: true, status: 200 });
    const form = new FormData();
    await apiFetch('/api/upload', { method: 'POST', body: form, isForm: true });
    const [, options] = globalThis.fetch.mock.calls[0];
    expect(options.body).toBe(form);
    expect(options.headers).toBeUndefined();
  });

  test('returns the response object on success', async () => {
    const response = { ok: true, status: 200 };
    mockFetchOnce(response);
    const result = await apiFetch('/api/thing');
    expect(result).toBe(response);
  });

  test('throws an Error using the server-provided message on failure', async () => {
    mockFetchOnce({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: 'Bad input.' }),
    });
    await expect(apiFetch('/api/thing')).rejects.toThrow('Bad input.');
  });

  test('throws a generic message when the error body is not JSON', async () => {
    mockFetchOnce({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('not json')),
    });
    await expect(apiFetch('/api/thing')).rejects.toThrow(/500/);
  });
});
