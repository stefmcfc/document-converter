const test = require('node:test');
const assert = require('node:assert/strict');
const exportService = require('../apps/slideDeck/exportService');
const presets = require('../../server/shared/presets');

const sampleSlides = [
  {
    id: 1,
    title: 'One',
    content: 'Body **one**',
    html: '<p>Body <strong>one</strong></p>',
    notes: '',
  },
  {
    id: 2,
    title: 'Two',
    content: 'Body two',
    html: '<p>Body two</p>',
    notes: 'Pause **here**',
  },
];

test('registers exactly the three deck themes', () => {
  assert.deepEqual(exportService.THEMES.sort(), ['dark', 'gradient', 'light']);
  for (const theme of exportService.THEMES) {
    assert.equal(presets.isValidPreset('deck-theme', theme), true);
  }
});

test('renderDeckDocument produces a self-contained document with no external requests', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', {});
  assert.doesNotMatch(doc, /https?:\/\//);
  assert.doesNotMatch(doc, /<link[^>]+href/);
  assert.match(doc, /<html/);
});

test('renderDeckDocument re-renders content itself and ignores client-sent html', () => {
  const tampered = [{ ...sampleSlides[0], html: '<script>alert(1)</script>' }];
  const doc = exportService.renderDeckDocument(tampered, 'light', {});
  assert.doesNotMatch(doc, /<script>alert\(1\)<\/script>/);
  assert.match(doc, /Body <strong>one<\/strong>/);
});

test('renderDeckDocument sanitizes markdown content', () => {
  const dangerous = [{ ...sampleSlides[0], content: '<script>alert(1)</script>Hi' }];
  const doc = exportService.renderDeckDocument(dangerous, 'light', {});
  assert.doesNotMatch(doc, /<script>alert/);
});

test('carries inline keyboard navigation and hash deep-linking', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', {});
  assert.match(doc, /ArrowRight/);
  assert.match(doc, /location\.hash/);
  assert.match(doc, /keydown/);
});

test('print layout emits every slide, one per page', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', {});
  assert.match(doc, /@media print/);
  assert.match(doc, /page-break-after/);
});

test('includeNotes renders notes through the sanitize pipeline', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', { includeNotes: true });
  assert.match(doc, /Pause <strong>here<\/strong>/);
});

test('a slide with no notes produces no notes page when includeNotes is true', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', { includeNotes: true });
  const notesPages = doc.match(/class="slide notes-page"/g) || [];
  assert.equal(notesPages.length, 1); // only slide 2 has notes
});

test('notes are omitted entirely when includeNotes is false', () => {
  const doc = exportService.renderDeckDocument(sampleSlides, 'light', { includeNotes: false });
  assert.doesNotMatch(doc, /class="slide notes-page"/);
  assert.doesNotMatch(doc, /Pause/);
});

test('exportPdf produces a real, non-empty PDF buffer', async () => {
  const pdf = await exportService.exportPdf(sampleSlides, 'gradient', {});
  assert.ok(pdf.length > 1000);
  assert.equal(pdf.slice(0, 4).toString('utf8'), '%PDF');
});
