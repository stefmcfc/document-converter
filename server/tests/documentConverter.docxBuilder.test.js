// .docx builder contract (spec §3 / EARS 2-3, extended by
// claude/specs/document-style-options-pdf-docx.md §4 / §9's EARS 10-13): AST nodes become
// native Word paragraphs and runs — verified by unzipping the generated file and reading its
// XML, not just checking it doesn't throw. jszip is the same zip library `docx` itself uses.
const test = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { buildAst } = require('../apps/documentConverter/markdownAst');
const { buildDocx } = require('../apps/documentConverter/docxBuilder');

const baseStyle = {
  fontFamily: 'Georgia, "Times New Roman", serif',
  lineHeight: 1.6,
  margin: 1,
  accent: '#2563EB',
  accentSoft: '#EFF6FF',
  headingStyle: 'plain',
  pageBreakOnH1: false,
  codeBlockStyle: 'palette',
  tableStyle: 'palette',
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

async function buildAndUnzip(markdown, styleOptions = baseStyle) {
  const buffer = await buildDocx(buildAst(markdown), styleOptions);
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

test('the font stack is reduced to its first family for Word', async () => {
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
  const buffer = await buildDocx([], baseStyle);
  const zip = await JSZip.loadAsync(buffer);
  assert.ok(zip.file('word/document.xml'));
});

// --- claude/specs/document-style-options-pdf-docx.md §9 EARS 10-13 ---

test('hyperlink runs carry the palette accent color and an underline, not the Hyperlink style (EARS 12)', async () => {
  const { documentXml } = await buildAndUnzip('[a link](https://example.com)', {
    ...baseStyle,
    accent: '#177D42',
  });
  assert.doesNotMatch(documentXml, /w:val="Hyperlink"/);
  assert.match(documentXml, /<w:u /); // explicit underline element on the run
  assert.match(documentXml, /w:val="177D42"/);
});

test('headingStyle "coloured" applies the accent color to heading runs', async () => {
  const { documentXml } = await buildAndUnzip('# Title', {
    ...baseStyle,
    headingStyle: 'coloured',
    accent: '#8B2FD1',
  });
  assert.match(documentXml, /w:val="8B2FD1"/);
});

test('headingStyle "shaded" applies paragraph shading from accentSoft', async () => {
  const { documentXml } = await buildAndUnzip('# Title', {
    ...baseStyle,
    headingStyle: 'shaded',
    accentSoft: '#F1E5FC',
  });
  assert.match(documentXml, /<w:shd[^>]*w:fill="F1E5FC"/);
});

test('headingStyle "lined" applies a paragraph bottom border in the accent color', async () => {
  const { documentXml } = await buildAndUnzip('# Title', {
    ...baseStyle,
    headingStyle: 'lined',
    accent: '#DC2626',
  });
  assert.match(documentXml, /<w:bottom[^>]*w:color="DC2626"/);
});

test('headingStyle "shaded-lined" applies both paragraph shading and a bottom border (claude/specs/style-step-sheet-layout.md EARS 5)', async () => {
  const { documentXml } = await buildAndUnzip('# Title', {
    ...baseStyle,
    headingStyle: 'shaded-lined',
    accent: '#DC2626',
    accentSoft: '#FCE1DE',
  });
  assert.match(documentXml, /<w:shd[^>]*w:fill="FCE1DE"/);
  assert.match(documentXml, /<w:bottom[^>]*w:color="DC2626"/);
});

test('headingStyle "plain" leaves headings uncolored, unshaded, unbordered', async () => {
  const { documentXml } = await buildAndUnzip('# Title', baseStyle);
  assert.doesNotMatch(documentXml, /<w:shd/);
  assert.doesNotMatch(documentXml, /<w:bottom/);
});

test('pageBreakOnH1 sets pageBreakBefore on every h1 except the first (EARS 11)', async () => {
  const { documentXml } = await buildAndUnzip('# First\n\nbody\n\n# Second\n\nbody', {
    ...baseStyle,
    pageBreakOnH1: true,
  });
  const count = (documentXml.match(/<w:pageBreakBefore\/>/g) || []).length;
  assert.equal(count, 1, `expected exactly one pageBreakBefore, got ${count}`);
});

test('pageBreakOnH1 false never sets pageBreakBefore', async () => {
  const { documentXml } = await buildAndUnzip('# First\n\n# Second', {
    ...baseStyle,
    pageBreakOnH1: false,
  });
  assert.doesNotMatch(documentXml, /<w:pageBreakBefore\/>/);
});

test('a fenced code block paragraph is shaded with accentSoft (codeBlockStyle "palette")', async () => {
  const { documentXml } = await buildAndUnzip('```\ncode line\n```', {
    ...baseStyle,
    accentSoft: '#D2FAF7',
  });
  assert.match(documentXml, /<w:shd[^>]*w:fill="D2FAF7"/);
});

// claude/specs/stages/13-code-table-neutral-styles.md EARS 3.
test('codeBlockStyle "grey" shades the code block with a fixed color regardless of accentSoft', async () => {
  const { documentXml } = await buildAndUnzip('```\ncode line\n```', {
    ...baseStyle,
    accentSoft: '#D2FAF7',
    codeBlockStyle: 'grey',
  });
  assert.match(documentXml, /<w:shd[^>]*w:fill="F5F5F5"/);
  assert.doesNotMatch(documentXml, /<w:shd[^>]*w:fill="D2FAF7"/);
});

test('a Markdown table still degrades to flattened plain-text paragraphs, not a real table (EARS 13)', async () => {
  const { documentXml } = await buildAndUnzip(
    ['| col a | col b |', '| ----- | ----- |', '| cell1 | cell2 |'].join('\n'),
    baseStyle
  );
  assert.doesNotMatch(documentXml, /<w:tbl>/);
  assert.match(documentXml, /cell1/);
});
