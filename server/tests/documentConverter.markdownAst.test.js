// Test-first contract for the Document Converter's Markdown→AST extraction (spec §2):
// a flat list of { type, ... } nodes with inline formatting flattened into `runs`, degrading
// unsupported structure to plain text instead of ever throwing.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildAst } = require('../apps/documentConverter/markdownAst');

test('headings map to heading nodes with level, plain text, and runs', () => {
  const ast = buildAst('# Title\n\n### Sub *point*');
  assert.equal(ast[0].type, 'heading');
  assert.equal(ast[0].level, 1);
  assert.equal(ast[0].text, 'Title');
  assert.deepEqual(ast[0].runs, [{ text: 'Title' }]);
  assert.equal(ast[1].level, 3);
  assert.deepEqual(ast[1].runs, [{ text: 'Sub ' }, { text: 'point', italic: true }]);
});

test('paragraph runs carry bold, italic, code, and link formatting', () => {
  const ast = buildAst('Plain **bold** *italic* `code` [site](https://example.com) end');
  assert.equal(ast.length, 1);
  assert.equal(ast[0].type, 'paragraph');
  assert.deepEqual(ast[0].runs, [
    { text: 'Plain ' },
    { text: 'bold', bold: true },
    { text: ' ' },
    { text: 'italic', italic: true },
    { text: ' ' },
    { text: 'code', code: true },
    { text: ' ' },
    { text: 'site', href: 'https://example.com' },
    { text: ' end' },
  ]);
});

test('nested inline formatting combines styles on one run', () => {
  const ast = buildAst('**bold and *both***');
  assert.deepEqual(ast[0].runs, [
    { text: 'bold and ', bold: true },
    { text: 'both', bold: true, italic: true },
  ]);
});

test('unordered and ordered lists become single-level list nodes with runs per item', () => {
  const ast = buildAst('- one\n- **two**\n\n1. first\n2. second');
  assert.equal(ast[0].type, 'list');
  assert.equal(ast[0].ordered, false);
  assert.deepEqual(ast[0].items, [[{ text: 'one' }], [{ text: 'two', bold: true }]]);
  assert.equal(ast[1].type, 'list');
  assert.equal(ast[1].ordered, true);
  assert.deepEqual(ast[1].items, [[{ text: 'first' }], [{ text: 'second' }]]);
});

test('blockquotes flatten to a single runs array', () => {
  const ast = buildAst('> quoted *words*');
  assert.equal(ast[0].type, 'blockquote');
  assert.deepEqual(ast[0].runs, [{ text: 'quoted ' }, { text: 'words', italic: true }]);
});

test('fenced code blocks keep their text and language, unformatted', () => {
  const ast = buildAst('```js\nconst x = 1;\nconst y = 2;\n```');
  assert.deepEqual(ast, [{ type: 'code', text: 'const x = 1;\nconst y = 2;', lang: 'js' }]);
});

test('a nested list flattens inner items into the parent item text instead of throwing', () => {
  const ast = buildAst('- outer\n  - inner one\n  - inner two');
  assert.equal(ast.length, 1);
  assert.equal(ast[0].type, 'list');
  assert.equal(ast[0].items.length, 1);
  const itemText = ast[0].items[0].map((run) => run.text).join('');
  assert.match(itemText, /outer/);
  assert.match(itemText, /inner one/);
  assert.match(itemText, /inner two/);
});

test('a table degrades to plain text instead of throwing', () => {
  const ast = buildAst('| a | b |\n| - | - |\n| 1 | 2 |');
  assert.ok(ast.length >= 1);
  const allText = ast
    .flatMap((node) => node.runs || [])
    .map((run) => run.text)
    .join(' ');
  assert.match(allText, /a/);
  assert.match(allText, /1/);
  for (const node of ast) assert.equal(node.type, 'paragraph');
});

test('an image degrades to its alt text with no formatting', () => {
  const ast = buildAst('before ![a chart](https://example.com/x.png) after');
  assert.equal(ast[0].type, 'paragraph');
  const texts = ast[0].runs.map((run) => run.text).join('');
  assert.match(texts, /a chart/);
  for (const run of ast[0].runs) {
    assert.equal(run.href, undefined);
  }
});

test('unrecognized inline tokens fall back to plain text with no formatting', () => {
  const ast = buildAst('~~struck~~');
  assert.equal(ast[0].type, 'paragraph');
  const flat = ast[0].runs.map((run) => run.text).join('');
  assert.match(flat, /struck/);
  for (const run of ast[0].runs) {
    assert.equal(run.bold, undefined);
    assert.equal(run.italic, undefined);
  }
});

test('empty and whitespace-only input produce an empty AST, never a throw', () => {
  assert.deepEqual(buildAst(''), []);
  assert.deepEqual(buildAst('   \n\n  '), []);
  assert.deepEqual(buildAst(undefined), []);
});

test('thematic breaks and raw HTML blocks are skipped, not crashed on', () => {
  const ast = buildAst('above\n\n---\n\n<div>raw</div>\n\nbelow');
  const types = ast.map((node) => node.type);
  assert.ok(!types.includes('hr'));
  assert.equal(ast[0].type, 'paragraph');
  assert.equal(ast.at(-1).type, 'paragraph');
});

test('a closing code fence followed by a trailing tab does not swallow the rest of the document', () => {
  const ast = buildAst('```\ncode\n```\t\n\n# After');
  assert.equal(ast[0].type, 'code');
  assert.equal(ast[0].text, 'code');
  assert.equal(ast[1].type, 'heading');
  assert.equal(ast[1].text, 'After');
});
