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
  return fetch(`${baseUrl}/api/slide-deck/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slides: [{ id: 1, content: 'a' }], format: 'html', theme: 'light' }),
  });
}

test('expensive endpoints return 429 with the standard error shape past the limit', async () => {
  for (let i = 0; i < 3; i++) {
    const res = await exportRequest();
    assert.equal(res.status, 200);
  }
  const limited = await exportRequest();
  assert.equal(limited.status, 429);
  const json = await limited.json();
  assert.equal(typeof json.error, 'string');
});

test('cheap endpoints (parse) are not subject to the export/enhance rate limit', async () => {
  for (let i = 0; i < 5; i++) {
    const res = await fetch(`${baseUrl}/api/slide-deck/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markdown: '# Title\nbody' }),
    });
    assert.equal(res.status, 200);
  }
});
