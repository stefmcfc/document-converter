const test = require('node:test');
const assert = require('node:assert/strict');
const { splitIntoChunks } = require('../apps/slideDeck/markdownParser');

test('splits on --- horizontal rules', () => {
  const chunks = splitIntoChunks('# One\nbody one\n\n---\n\n# Two\nbody two');
  assert.equal(chunks.length, 2);
  assert.match(chunks[0], /One/);
  assert.match(chunks[1], /Two/);
});

test('falls back to splitting on #/## headings when no HRs exist', () => {
  const chunks = splitIntoChunks('# One\nbody one\n\n## Two\nbody two');
  assert.equal(chunks.length, 2);
});

test('content before the first delimiter becomes the first slide', () => {
  const chunks = splitIntoChunks('Intro text\n\n---\n\n# Two\nbody');
  assert.equal(chunks.length, 2);
  assert.match(chunks[0], /Intro text/);
});

test('--- inside a fenced code block is not a delimiter', () => {
  const md = '# One\n```\na\n---\nb\n```\n\n---\n\n# Two';
  const chunks = splitIntoChunks(md);
  assert.equal(chunks.length, 2);
  assert.match(chunks[0], /```/);
  assert.match(chunks[0], /\n---\n/);
});

test('# heading inside a fenced code block is not a delimiter', () => {
  const md = '# One\nbody\n```\n# not a heading\n```';
  const chunks = splitIntoChunks(md);
  assert.equal(chunks.length, 1);
});

test('--- directly under text (setext heading) is not a delimiter', () => {
  const md = 'Setext Heading\n---\n\nbody\n\n---\n\n# Real Slide Two';
  const chunks = splitIntoChunks(md);
  assert.equal(chunks.length, 2);
  assert.match(chunks[0], /Setext Heading/);
});

test('chunk without a heading gets a null title', () => {
  const chunks = splitIntoChunks('just some text, no heading');
  assert.equal(chunks.length, 1);
});

test('empty and non-string input produce zero slides', () => {
  assert.deepEqual(splitIntoChunks(''), []);
  assert.deepEqual(splitIntoChunks(null), []);
  assert.deepEqual(splitIntoChunks(undefined), []);
});

test('empty segments between delimiters are dropped', () => {
  const chunks = splitIntoChunks('# One\nbody\n\n---\n\n---\n\n# Two\nbody');
  assert.equal(chunks.length, 2);
});

test('CRLF line endings are handled', () => {
  const chunks = splitIntoChunks('# One\r\nbody one\r\n\r\n---\r\n\r\n# Two\r\nbody two');
  assert.equal(chunks.length, 2);
});
