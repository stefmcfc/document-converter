const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../app');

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

const sampleMarkdown = '# One\nbody one\n\n---\n\n# Two\nbody two';

test('GET /api/health reports status and enhancement availability as a boolean', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const json = await res.json();
  assert.equal(res.status, 200);
  assert.equal(json.status, 'ok');
  assert.equal(typeof json.enhancementAvailable, 'boolean');
});

test('POST /api/slide-deck/upload rejects a non-.md file', async () => {
  const form = new FormData();
  form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');
  const res = await fetch(`${baseUrl}/api/slide-deck/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /\.md/);
});

test('POST /api/slide-deck/upload rejects a file over the 5 MB limit', async () => {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'text/markdown' }),
    'huge.md'
  );
  const res = await fetch(`${baseUrl}/api/slide-deck/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /too large/i);
});

test('POST /api/slide-deck/upload accepts a .md file and returns its content', async () => {
  const form = new FormData();
  form.append('file', new Blob([sampleMarkdown], { type: 'text/markdown' }), 'deck.md');
  const res = await fetch(`${baseUrl}/api/slide-deck/upload`, { method: 'POST', body: form });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.markdown, sampleMarkdown);
});

test('POST /api/slide-deck/parse splits markdown into slides', async () => {
  const res = await post('/api/slide-deck/parse', { markdown: sampleMarkdown });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.slides.length, 2);
  assert.equal(json.slides[0].id, 1);
});

test('POST /api/slide-deck/parse rejects missing markdown with 400 and the standard shape', async () => {
  const res = await post('/api/slide-deck/parse', {});
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(typeof json.error, 'string');
  assert.equal(json.stack, undefined);
});

test('POST /api/slide-deck/render returns sanitized html', async () => {
  const res = await post('/api/slide-deck/render', { markdown: '<script>alert(1)</script>hi' });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.doesNotMatch(json.html, /<script/i);
});

test('POST /api/slide-deck/enhance rejects an unknown mode with 400', async () => {
  const res = await post('/api/slide-deck/enhance', {
    slides: [{ id: 1, content: 'a' }],
    mode: 'summarize',
  });
  assert.equal(res.status, 400);
});

test('POST /api/slide-deck/enhance rejects missing slides with 400', async () => {
  const res = await post('/api/slide-deck/enhance', { mode: 'improve' });
  assert.equal(res.status, 400);
});

test('POST /api/slide-deck/enhance returns 503 when no AI provider is configured', async () => {
  const original = process.env.OPENAI_API_KEY;
  try {
    delete process.env.OPENAI_API_KEY;
    const res = await post('/api/slide-deck/enhance', {
      slides: [{ id: 1, content: 'a' }],
      mode: 'improve',
    });
    assert.equal(res.status, 503);
  } finally {
    if (original === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = original;
  }
});

test('POST /api/slide-deck/export rejects an invalid theme with 400', async () => {
  const res = await post('/api/slide-deck/export', {
    slides: [{ id: 1, content: 'a' }],
    format: 'html',
    theme: 'not-a-theme',
  });
  assert.equal(res.status, 400);
});

test('POST /api/slide-deck/export downloads a self-contained HTML file', async () => {
  const res = await post('/api/slide-deck/export', {
    slides: [{ id: 1, title: 'One', content: 'body' }],
    format: 'html',
    theme: 'light',
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition'), /attachment/);
  const text = await res.text();
  assert.match(text, /<html/);
});

test('POST /api/slide-deck/export downloads a real PDF', async () => {
  const res = await post('/api/slide-deck/export', {
    slides: [{ id: 1, title: 'One', content: 'body' }],
    format: 'pdf',
    theme: 'dark',
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.subarray(0, 4).toString('ascii'), '%PDF');
});

test('an unknown /api route returns 404 with the standard error shape', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const json = await res.json();
  assert.equal(typeof json.error, 'string');
});

test('a disallowed CORS origin does not receive an Access-Control-Allow-Origin header', async () => {
  const res = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'http://evil.example.com' },
  });
  assert.notEqual(res.headers.get('access-control-allow-origin'), 'http://evil.example.com');
});

test('responses never leak a stack trace', async () => {
  const res = await post('/api/slide-deck/enhance', { slides: 'not-an-array', mode: 'improve' });
  const text = await res.text();
  assert.doesNotMatch(text, /at [\w.]+ \(/); // typical "at functionName (" stack frame shape
});
