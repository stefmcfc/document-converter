// .docx builder contract (spec §3 / EARS 2-3): AST nodes become native Word paragraphs and
// runs — verified by unzipping the generated file and reading its XML, not just checking it
// doesn't throw. jszip is the same zip library `docx` itself uses.
const test = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { buildAst } = require('../apps/documentConverter/markdownAst');
const { buildDocx } = require('../apps/documentConverter/docxBuilder');

const preset = {
  headingFont: 'Georgia, "Times New Roman", serif',
  bodyFont: 'Georgia, "Times New Roman", serif',
  lineHeight: 1.6,
  margin: 1,
};

const sampleMarkdown = [
  '# Report Title',
  '',
  'An intro with **bold**, *italic*, `inline code`, and a [link](https://example.com/ref).',
  '',
  '- first bullet',
  '- second bullet',
  '',
  '1. step one',
  '2. step two',
  '',
  '> a quoted line',
  '',
  '```js',
  'const answer = 42;',
  '```',
].join('\n');

async function buildAndUnzip(markdown) {
  const buffer = await buildDocx(buildAst(markdown), preset);
  const zip = await JSZip.loadAsync(buffer);
  return {
    buffer,
    documentXml: await zip.file('word/document.xml').async('string'),
    relsXml: await zip.file('word/_rels/document.xml.rels').async('string'),
  };
}

test('produces a zip-signature .docx buffer', async () => {
  const { buffer } = await buildAndUnzip(sampleMarkdown);
  assert.equal(buffer.subarray(0, 2).toString('ascii'), 'PK');
});

test('headings become native Word headings, not plain text', async () => {
  const { documentXml } = await buildAndUnzip(sampleMarkdown);
  assert.match(documentXml, /w:val="Heading1"/);
  assert.match(documentXml, /Report Title/);
});

test('bold, italic, and code formatting become native runs, not literal Markdown syntax', async () => {
  const { documentXml } = await buildAndUnzip(sampleMarkdown);
  assert.match(documentXml, /<w:b\/>/);
  assert.match(documentXml, /<w:i\/>/);
  assert.doesNotMatch(documentXml, /\*\*/); // no leftover ** markers
  assert.match(documentXml, /inline code/);
});

test('links become real hyperlink relationships targeting the href', async () => {
  const { documentXml, relsXml } = await buildAndUnzip(sampleMarkdown);
  assert.match(documentXml, /<w:hyperlink/);
  assert.match(relsXml, /https:\/\/example\.com\/ref/);
});

test('every block node yields its own Word paragraph with the content preserved', async () => {
  const { documentXml } = await buildAndUnzip(sampleMarkdown);
  for (const text of [
    'first bullet',
    'second bullet',
    'step one',
    'step two',
    'a quoted line',
    'const answer = 42;',
  ]) {
    assert.ok(documentXml.includes(text), `expected document.xml to contain "${text}"`);
  }
});

test('page margins come from the preset (inches to twips)', async () => {
  const { documentXml } = await buildAndUnzip(sampleMarkdown);
  assert.match(documentXml, /w:top="1440"/); // 1 inch
});

test('the preset font stack is reduced to its first family for Word', async () => {
  const { documentXml } = await buildAndUnzip(sampleMarkdown);
  assert.match(documentXml, /w:ascii="Georgia"/);
  assert.doesNotMatch(documentXml, /Georgia, /); // never the raw CSS stack
});

test('tables, images, and nested lists degrade instead of throwing (EARS 3)', async () => {
  const awkward = [
    '| col a | col b |',
    '| ----- | ----- |',
    '| cell1 | cell2 |',
    '',
    '![alt words](https://example.com/pic.png)',
    '',
    '- outer item',
    '  - inner item',
  ].join('\n');
  const { documentXml } = await buildAndUnzip(awkward);
  assert.match(documentXml, /cell1/);
  assert.match(documentXml, /alt words/);
  assert.match(documentXml, /outer item/);
  assert.match(documentXml, /inner item/);
});

test('an empty AST still produces a valid, openable document', async () => {
  const buffer = await buildDocx([], preset);
  const zip = await JSZip.loadAsync(buffer);
  assert.ok(zip.file('word/document.xml'));
});
