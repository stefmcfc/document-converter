const test = require('node:test');
const assert = require('node:assert/strict');
const { generateSlides } = require('../apps/slideDeck/slideGenerator');

test('generates slides with sequential ids and empty notes', () => {
  const slides = generateSlides('# One\nbody\n\n---\n\n# Two\nbody');
  assert.deepEqual(
    slides.map((s) => s.id),
    [1, 2]
  );
  assert.deepEqual(
    slides.map((s) => s.notes),
    ['', '']
  );
});

test('extracts the heading as title and does not duplicate it in content/html', () => {
  const [slide] = generateSlides('# My Title\nSome body text');
  assert.equal(slide.title, 'My Title');
  assert.doesNotMatch(slide.content, /My Title/);
  assert.doesNotMatch(slide.html, /My Title/);
  assert.match(slide.content, /Some body text/);
});

test('a chunk with no heading gets a null title and unchanged content', () => {
  const [slide] = generateSlides('just body text, no heading');
  assert.equal(slide.title, null);
  assert.match(slide.content, /just body text/);
});

test('renders sanitized html for the body content', () => {
  const [slide] = generateSlides('# Title\n<script>alert(1)</script>body');
  assert.doesNotMatch(slide.html, /<script/i);
});

test('empty markdown produces zero slides', () => {
  assert.deepEqual(generateSlides(''), []);
});
