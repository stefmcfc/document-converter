// /api/documents/* contract tests (spec §6, EARS 1, 5, 7-13). The enhance success/fallback
// paths monkeypatch the shared aiService module (same require-cache instance the route
// uses) rather than calling a real provider.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../app');
const aiService = require('../shared/aiService');

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

function post(path, body) {
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Long enough to force PDF pagination (EARS 13).
const longMarkdown =
  '# Long Document\n\n' +
  Array.from(
    { length: 120 },
    (_, i) =>
      `## Section ${i + 1}\n\nThis paragraph exists to push the document across multiple ` +
      'pages. It repeats enough words that the rendered PDF cannot possibly fit on one page.'
  ).join('\n\n');

test('POST /api/documents/upload accepts a .md file and returns its content', async () => {
  const form = new FormData();
  form.append('file', new Blob(['# Doc'], { type: 'text/markdown' }), 'doc.md');
  const res = await fetch(`${baseUrl}/api/documents/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).markdown, '# Doc');
});

test('POST /api/documents/upload rejects a non-.md file', async () => {
  const form = new FormData();
  form.append('file', new Blob(['x'], { type: 'text/plain' }), 'doc.txt');
  const res = await fetch(`${baseUrl}/api/documents/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /\.md/);
});

test('POST /api/documents/upload rejects a file over the 5 MB limit', async () => {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'text/markdown' }),
    'huge.md'
  );
  const res = await fetch(`${baseUrl}/api/documents/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /too large/i);
});

test('POST /api/documents/render returns sanitized whole-document HTML with no slide splitting (EARS 1)', async () => {
  const res = await post('/api/documents/render', {
    markdown: '# One\n\n---\n\n# Two <script>alert(1)</script>',
  });
  assert.equal(res.status, 200);
  const { html } = await res.json();
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /One/);
  assert.match(html, /Two/); // both sides of the --- are in one render
});

test('POST /api/documents/enhance rejects an unsupported mode like "notes" with 400 (EARS 8)', async () => {
  const res = await post('/api/documents/enhance', { markdown: '# Doc', mode: 'notes' });
  assert.equal(res.status, 400);
  assert.equal(typeof (await res.json()).error, 'string');
});

test('POST /api/documents/enhance returns 503 when no AI provider is configured (EARS 9)', async () => {
  const original = process.env.OPENAI_API_KEY;
  try {
    delete process.env.OPENAI_API_KEY;
    const res = await post('/api/documents/enhance', { markdown: '# Doc', mode: 'improve' });
    assert.equal(res.status, 503);
  } finally {
    if (original === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = original;
  }
});

test('POST /api/documents/enhance returns the model rewrite of the whole document (EARS 7)', async (t) => {
  t.mock.method(aiService, 'isAvailable', () => true);
  t.mock.method(aiService, 'enhance', async ({ items, field }) => {
    assert.deepEqual(items, [{ id: 1, content: '# Doc\n\ntext' }]);
    assert.equal(field, 'content');
    return [{ id: 1, content: '# Doc\n\nrewritten text' }];
  });
  const res = await post('/api/documents/enhance', { markdown: '# Doc\n\ntext', mode: 'improve' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).markdown, '# Doc\n\nrewritten text');
});

test('POST /api/documents/enhance leaves markdown unchanged when the model output is unusable (EARS 10)', async (t) => {
  t.mock.method(aiService, 'isAvailable', () => true);
  t.mock.method(aiService, 'enhance', async () => []); // model skipped/mangled the item
  const res = await post('/api/documents/enhance', { markdown: '# Original', mode: 'expand' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).markdown, '# Original');
});

test('POST /api/documents/export rejects an unknown stylePreset with 400 (EARS 5)', async () => {
  const res = await post('/api/documents/export', {
    markdown: '# Doc',
    format: 'html',
    stylePreset: 'not-a-preset',
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(typeof json.error, 'string');
  assert.equal(json.stack, undefined);
});

test('POST /api/documents/export rejects an unknown format with 400', async () => {
  const res = await post('/api/documents/export', {
    markdown: '# Doc',
    format: 'rtf',
    stylePreset: 'formal-report',
  });
  assert.equal(res.status, 400);
});

test('POST /api/documents/export format=html downloads a self-contained HTML document (EARS 11)', async () => {
  const res = await post('/api/documents/export', {
    markdown: '# Doc\n\nbody',
    format: 'html',
    stylePreset: 'formal-report',
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition'), /attachment/);
  const text = await res.text();
  assert.match(text, /<html/);
  assert.doesNotMatch(text, /<link/i);
});

test('POST /api/documents/export format=docx downloads a valid .docx (EARS 12)', async () => {
  const res = await post('/api/documents/export', {
    markdown: '# Doc\n\nbody',
    format: 'docx',
    stylePreset: 'compact-outline',
  });
  assert.equal(res.status, 200);
  assert.equal(
    res.headers.get('content-type'),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.subarray(0, 2).toString('ascii'), 'PK'); // zip signature
});

test('POST /api/documents/export format=pdf downloads a multi-page PDF (EARS 13)', async () => {
  const res = await post('/api/documents/export', {
    markdown: longMarkdown,
    format: 'pdf',
    stylePreset: 'formal-report',
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.subarray(0, 4).toString('ascii'), '%PDF');
  // Count page objects: a document this long must paginate, and must not degenerate into
  // one-page-per-heading (120 sections but far fewer pages than that).
  const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.ok(pages > 1, `expected a multi-page PDF, got ${pages} page(s)`);
  assert.ok(pages < 120, `expected continuous flow, got one page per heading (${pages})`);
});

test('document API errors never leak a stack trace', async () => {
  const res = await post('/api/documents/enhance', { markdown: 42, mode: 'improve' });
  const text = await res.text();
  assert.doesNotMatch(text, /at [\w.]+ \(/);
});
