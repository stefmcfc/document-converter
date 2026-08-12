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

test('GFM table alignment markers become align attributes on th/td, not just the default', () => {
  const html = render('| Left | Center | Right |\n| :--- | :---: | ---: |\n| a | b | c |\n');
  assert.match(html, /<th align="left">Left<\/th>/);
  assert.match(html, /<th align="center">Center<\/th>/);
  assert.match(html, /<th align="right">Right<\/th>/);
  assert.match(html, /<td align="center">b<\/td>/);
  assert.match(html, /<td align="right">c<\/td>/);
});

// marked (as of 18.0.9) only ignores a trailing *space* after a closing code fence, not a
// trailing *tab* — CommonMark requires both to be ignored. A tab there leaves the fence
// "open" in marked's eyes, silently swallowing the rest of the document (including real
// headings) into one giant code block. Common in copy-pasted Markdown from other editors.
test('a closing code fence followed by a trailing tab still closes the block', () => {
  const html = render('```\ncode\n```\t\n\n# After');
  assert.match(html, /<pre><code>code\n<\/code><\/pre>/);
  assert.match(html, /<h1[^>]*>After<\/h1>/);
  assert.doesNotMatch(html, /# After/); // never leaks as literal, unparsed text
});

test('a closing code fence followed by trailing spaces still closes the block', () => {
  const html = render('```\ncode\n```   \n\n# After');
  assert.match(html, /<h1[^>]*>After<\/h1>/);
});

test('a closing tilde fence followed by a trailing tab still closes the block', () => {
  const html = render('~~~\ncode\n~~~\t\n\n# After');
  assert.match(html, /<h1[^>]*>After<\/h1>/);
});

test('an indented closing fence (up to 3 spaces) with a trailing tab still closes', () => {
  const html = render('```\ncode\n   ```\t\n\n# After');
  assert.match(html, /<h1[^>]*>After<\/h1>/);
});

test('a fence-looking line that is not actually a closer (has an info string) is untouched', () => {
  // Not a valid closing fence per CommonMark (closing fences take no info string) — normalizing
  // must not corrupt an opening fence that happens to have trailing content of its own.
  const html = render('```js\t\nconst x = 1;\n```');
  assert.match(html, /<pre><code class="language-js">/);
});

test('footnote references render as working, linked anchors', () => {
  const html = render('Here is a claim[^1].\n\n[^1]: The supporting detail.');
  assert.match(html, /<sup><a[^>]*href="#footnote-1"[^>]*>1<\/a><\/sup>/);
  assert.match(html, /<section class="footnotes"/);
  assert.match(html, /The supporting detail\./);
  // Back-reference from the footnote body to where it was cited, so the link is round-trippable.
  assert.match(html, /<a href="#footnote-ref-1"[^>]*>/);
});

test('a footnote label survives sanitization intact', () => {
  const html = render('Claim[^first].\n\n[^first]: Detail.');
  assert.match(html, /href="#footnote-first"/);
  assert.match(html, /id="footnote-first"/);
});
