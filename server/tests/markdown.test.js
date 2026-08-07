const test = require('node:test');
const assert = require('node:assert/strict');
const { render } = require('../shared/markdown');

test('renders basic markdown to HTML', () => {
  const html = render('# Title\n\nSome **bold** text.');
  assert.match(html, /<h1[^>]*>Title<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test('preserves heading levels, so downstream consumers can build an outline/TOC', () => {
  const html = render('# One\n\n## Two');
  assert.match(html, /<h1[^>]*>One<\/h1>/);
  assert.match(html, /<h2[^>]*>Two<\/h2>/);
});

test('strips <script> tags embedded in markdown', () => {
  const html = render('Hello <script>alert(1)</script> world');
  assert.doesNotMatch(html, /<script/i);
});

test('strips event handler attributes', () => {
  const html = render('<img src="x.png" onerror="alert(1)">');
  assert.doesNotMatch(html, /onerror/i);
});

test('strips javascript: URLs', () => {
  const html = render('[click me](javascript:alert(1))');
  assert.doesNotMatch(html, /javascript:/i);
});

test('preserves safe inline HTML', () => {
  const html = render('<em>emphasis</em> and <a href="https://example.com">a link</a>');
  assert.match(html, /<em>emphasis<\/em>/);
  assert.match(html, /<a href="https:\/\/example\.com">a link<\/a>/);
});

test('empty input renders to empty-ish output without throwing', () => {
  assert.doesNotThrow(() => render(''));
});
