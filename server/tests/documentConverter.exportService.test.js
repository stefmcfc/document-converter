// Document export service: preset registration (EARS 4), self-contained HTML export driven
// by preset tokens (EARS 11), and the .docx path reading the same tokens (EARS 6's automated
// half — visual consistency itself is manual).
const test = require('node:test');
const assert = require('node:assert/strict');
const presets = require('../shared/presets');
const exportService = require('../apps/documentConverter/exportService');

test('at least 2 document-style presets are registered (EARS 4)', () => {
  const ids = presets.listPresets('document-style');
  assert.ok(ids.length >= 2, `expected >= 2 presets, got ${ids.length}`);
  assert.deepEqual(exportService.STYLE_PRESETS, ids);
});

test('every preset carries the full token shape the exporters read', () => {
  for (const id of exportService.STYLE_PRESETS) {
    const tokens = presets.getPreset('document-style', id);
    assert.equal(typeof tokens.headingFont, 'string');
    assert.equal(typeof tokens.bodyFont, 'string');
    assert.equal(typeof tokens.lineHeight, 'number');
    assert.equal(typeof tokens.margin, 'number');
  }
});

test('HTML export is a single self-contained document with no external requests (EARS 11)', () => {
  const html = exportService.renderDocumentDocument('# Title\n\nbody text', 'formal-report');
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /body text/);
  // Self-contained: no external stylesheets, scripts, or fonts fetched over the network.
  assert.doesNotMatch(html, /<link/i);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /https?:\/\/[^"']*\.(css|js|woff)/i);
});

test('HTML export exposes the preset tokens as CSS custom properties', () => {
  const html = exportService.renderDocumentDocument('text', 'compact-outline');
  const tokens = presets.getPreset('document-style', 'compact-outline');
  assert.ok(html.includes(`--line-height: ${tokens.lineHeight}`));
  assert.ok(html.includes(`--margin: ${tokens.margin}in`));
  assert.ok(html.includes(`--body-font: ${tokens.bodyFont}`));
  assert.ok(html.includes(`--heading-font: ${tokens.headingFont}`));
});

test('HTML export renders the whole document continuously — no slide splitting (EARS 1 shape)', () => {
  const html = exportService.renderDocumentDocument('# One\n\n---\n\n# Two', 'formal-report');
  assert.doesNotMatch(html, /class="slide"/);
  assert.match(html, /One/);
  assert.match(html, /Two/);
});

test('HTML export output is sanitized', () => {
  const html = exportService.renderDocumentDocument(
    'safe <script>alert(1)</script> text',
    'formal-report'
  );
  assert.doesNotMatch(html.split('</style>')[1], /<script/i);
});

test('exportDocx produces a .docx buffer from the preset tokens', async () => {
  const buffer = await exportService.exportDocx('# Title\n\nbody', 'formal-report');
  assert.equal(buffer.subarray(0, 2).toString('ascii'), 'PK');
});
