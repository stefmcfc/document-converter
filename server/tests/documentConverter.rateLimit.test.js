// EARS 14: /api/documents/export sits behind the same per-IP rate limit shape as slide-deck's
// expensive endpoints (this app has no /enhance — claude/specs/remove-document-converter-ai-
// enhancement.md). Own process (own RATE_LIMIT_MAX) — node --test runs each file separately,
// so this doesn't bleed into the other API tests.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.RATE_LIMIT_MAX = '3';
const app = require('../app');

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

function exportRequest() {
  return fetch(`${baseUrl}/api/documents/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      markdown: '# Doc',
      format: 'html',
      stylePreset: 'formal-report',
      // claude/specs/html-dark-mode-theme.md §6 — required for format: "html" too now.
      fontPreset: 'system-sans',
      colorPalette: 'default',
      headingStyle: 'plain',
      codeBlockStyle: 'palette',
      tableStyle: 'palette',
      backgroundTheme: 'light',
    }),
  });
}

test('document export returns 429 with the standard error shape past the limit', async () => {
  for (let i = 0; i < 3; i++) {
    const res = await exportRequest();
    assert.equal(res.status, 200);
  }
  const limited = await exportRequest();
  assert.equal(limited.status, 429);
  assert.equal(typeof (await limited.json()).error, 'string');
});

test('cheap document endpoints (render) are not subject to the expensive limit', async () => {
  for (let i = 0; i < 5; i++) {
    const res = await fetch(`${baseUrl}/api/documents/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markdown: '# Title\nbody' }),
    });
    assert.equal(res.status, 200);
  }
});
