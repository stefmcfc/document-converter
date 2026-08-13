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
    assert.equal(typeof tokens.lineHeight, 'number');
    assert.equal(typeof tokens.margin, 'number');
  }
});

// Font was removed from document-style entirely (not just unread) — every format sources it
// from document-font instead (claude/specs/html-dark-mode-theme.md §2 brought "html" to parity
// with the PDF/.docx decoupling document-style-options-pdf-docx.md §2.3 already did).
test('document-style presets carry no font fields', () => {
  for (const id of exportService.STYLE_PRESETS) {
    const tokens = presets.getPreset('document-style', id);
    assert.equal(tokens.headingFont, undefined);
    assert.equal(tokens.bodyFont, undefined);
  }
});

// --- claude/specs/document-style-options-pdf-docx.md — new preset sets & PDF-only renderer ---

const printStyle = {
  stylePreset: 'formal-report',
  fontPreset: 'classic-serif',
  colorPalette: 'default',
  headingStyle: 'plain',
  pageBreakOnH1: false,
  codeBlockStyle: 'palette',
  tableStyle: 'palette',
};

// --- claude/specs/html-dark-mode-theme.md — HTML brought to parity with PDF, plus dark mode ---

const htmlStyle = { ...printStyle, backgroundTheme: 'light' };

test('HTML export is a single self-contained document with no external requests (EARS 11)', () => {
  const html = exportService.renderStandaloneHtmlDocument('# Title\n\nbody text', htmlStyle);
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /body text/);
  // Self-contained: no external stylesheets, scripts, or fonts fetched over the network.
  assert.doesNotMatch(html, /<link/i);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /https?:\/\/[^"']*\.(css|js|woff)/i);
});

test('HTML export exposes the preset tokens as CSS custom properties, in parity with PDF (stage 17 §10 EARS 2)', () => {
  const html = exportService.renderStandaloneHtmlDocument('text', {
    ...htmlStyle,
    stylePreset: 'compact-outline',
  });
  const layout = presets.getPreset('document-style', 'compact-outline');
  const font = presets.getPreset('document-font', htmlStyle.fontPreset);
  const palette = presets.getPreset('document-palette', htmlStyle.colorPalette);
  assert.ok(html.includes(`--line-height: ${layout.lineHeight}`));
  assert.ok(html.includes(`--margin: ${layout.margin}in`));
  assert.ok(html.includes(`--doc-font: ${font.fontFamily}`));
  assert.ok(html.includes(`--doc-accent: ${palette.accent}`));
  assert.ok(html.includes(`--doc-accent-soft: ${palette.accentSoft}`));
  assert.ok(html.includes(`--doc-soft-text: ${palette.softText}`));
});

test('HTML export renders the whole document continuously — no slide splitting (EARS 1 shape)', () => {
  const html = exportService.renderStandaloneHtmlDocument('# One\n\n---\n\n# Two', htmlStyle);
  assert.doesNotMatch(html, /class="slide"/);
  assert.match(html, /One/);
  assert.match(html, /Two/);
});

test('HTML export CSS respects GFM table alignment instead of forcing every column left', () => {
  const html = exportService.renderStandaloneHtmlDocument('text', htmlStyle);
  // A blanket `th, td { text-align: left }` with no overrides silently defeats marked's
  // align="center"/"right" attribute (deprecated HTML attrs lose to any author stylesheet
  // rule) — these overrides are what let non-default alignment actually render.
  assert.match(html, /th\[align='center'\], td\[align='center'\] \{ text-align: center; \}/);
  assert.match(html, /th\[align='right'\], td\[align='right'\] \{ text-align: right; \}/);
});

test('HTML export output is sanitized', () => {
  const html = exportService.renderStandaloneHtmlDocument(
    'safe <script>alert(1)</script> text',
    htmlStyle
  );
  assert.doesNotMatch(html.split('</style>')[1], /<script/i);
});

test('HTML export at default settings applies the default palette (stage 17 §10 EARS 8, accepted default-appearance change)', () => {
  const html = exportService.renderStandaloneHtmlDocument('```\ncode\n```\n\ntext', htmlStyle);
  assert.ok(html.includes('--doc-page-bg: #ffffff'));
  assert.match(html, /pre \{[^}]*background: var\(--doc-accent-soft\)/);
  assert.match(html, /a \{ color: var\(--doc-accent\); text-decoration: underline; \}/);
});

test('backgroundTheme "dark" resolves to the dark surface tokens and DARK_SURFACE_BG (stage 17 §10 EARS 5)', () => {
  const html = exportService.renderStandaloneHtmlDocument('# Title', {
    ...htmlStyle,
    backgroundTheme: 'dark',
  });
  const palette = presets.getPreset('document-palette', 'default');
  assert.ok(html.includes(`--doc-accent: ${palette.accentDark}`));
  assert.ok(html.includes(`--doc-accent-soft: ${palette.accentSoftDark}`));
  assert.ok(html.includes(`--doc-soft-text: ${palette.softTextDark}`));
  assert.ok(html.includes('--doc-page-bg: #19181D'));
});

test('backgroundTheme "dark" keeps codeBlockStyle "grey"/tableStyle "black" legible against the dark page (stage 17 §10 EARS 6)', () => {
  const html = exportService.renderStandaloneHtmlDocument('```\ncode\n```\n\ntext', {
    ...htmlStyle,
    backgroundTheme: 'dark',
    codeBlockStyle: 'grey',
    tableStyle: 'black',
  });
  assert.doesNotMatch(html, /pre \{[^}]*background: #f5f5f5/);
  assert.doesNotMatch(html, /border: 1px solid #1a1a1a/);
});

test('backgroundTheme "system-auto" emits both a light :root and a prefers-color-scheme dark block, no script (stage 17 §10 EARS 7)', () => {
  const html = exportService.renderStandaloneHtmlDocument('# Title', {
    ...htmlStyle,
    backgroundTheme: 'system-auto',
  });
  const palette = presets.getPreset('document-palette', 'default');
  assert.match(html, /:root \{[^}]*--doc-accent: #2563EB/);
  assert.match(html, /@media \(prefers-color-scheme: dark\) \{\s*:root \{/);
  assert.ok(html.includes(palette.accentDark));
  assert.doesNotMatch(html, /<script/i);
});

test('backgroundTheme "transparent" sets no page background fill (stage 17 §10 EARS 9)', () => {
  const html = exportService.renderStandaloneHtmlDocument('text', {
    ...htmlStyle,
    backgroundTheme: 'transparent',
  });
  assert.ok(html.includes('--doc-page-bg: transparent'));
});

test('pageBreakOnH1 has no effect on HTML output (docx/pdf-only)', () => {
  const html = exportService.renderStandaloneHtmlDocument('# A\n\n# B', {
    ...htmlStyle,
    pageBreakOnH1: true,
  });
  assert.doesNotMatch(html, /h1:not\(:first-of-type\)/);
});

test('exportDocx produces a .docx buffer from the resolved style options', async () => {
  const buffer = await exportService.exportDocx('# Title\n\nbody', printStyle);
  assert.equal(buffer.subarray(0, 2).toString('ascii'), 'PK');
});

test('at least 4 document-font presets are registered (EARS 1)', () => {
  const ids = presets.listPresets('document-font');
  assert.ok(ids.length >= 4, `expected >= 4 presets, got ${ids.length}`);
  assert.deepEqual(exportService.FONT_PRESETS, ids);
  for (const id of ids) {
    assert.equal(typeof presets.getPreset('document-font', id).fontFamily, 'string');
  }
});

test('exactly 10 document-palette presets are registered, matching accent-palette-switcher.md (EARS 1)', () => {
  const ids = presets.listPresets('document-palette');
  assert.equal(ids.length, 10);
  assert.deepEqual(exportService.PALETTE_PRESETS, ids);
  const defaultPalette = presets.getPreset('document-palette', 'default');
  assert.equal(defaultPalette.accent, '#2563EB');
  assert.equal(defaultPalette.accentSoft, '#EFF6FF'); // NOT palettes.js's #F5F6FA page-bg override
});

test('every document-palette entry carries dark-surface tokens (stage 17 §10 EARS 4)', () => {
  for (const id of exportService.PALETTE_PRESETS) {
    const palette = presets.getPreset('document-palette', id);
    for (const field of ['accentDark', 'accentSoftDark', 'softText', 'softTextDark']) {
      assert.equal(typeof palette[field], 'string', `${id}.${field} should be a hex string`);
      assert.match(palette[field], /^#[0-9A-Fa-f]{6}$/);
    }
  }
});

test('renderPrintDocument forces a white page background regardless of palette/heading style (EARS 4)', () => {
  const html = exportService.renderPrintDocument('# Title', {
    ...printStyle,
    colorPalette: 'red',
    headingStyle: 'shaded',
  });
  assert.match(html, /background:\s*#ffffff/);
});

test('renderPrintDocument exposes the resolved palette/font as CSS custom properties', () => {
  const html = exportService.renderPrintDocument('text', { ...printStyle, colorPalette: 'teal' });
  const palette = presets.getPreset('document-palette', 'teal');
  const font = presets.getPreset('document-font', printStyle.fontPreset);
  assert.ok(html.includes(`--doc-accent: ${palette.accent}`));
  assert.ok(html.includes(`--doc-accent-soft: ${palette.accentSoft}`));
  assert.ok(html.includes(`--doc-font: ${font.fontFamily}`));
});

test('renderPrintDocument headingStyle "plain" adds no heading color/background/border rule', () => {
  const html = exportService.renderPrintDocument('# Title', {
    ...printStyle,
    headingStyle: 'plain',
  });
  assert.doesNotMatch(html, /h1, h2, h3, h4, h5, h6 \{ color:/);
});

test('renderPrintDocument headingStyle "shaded" colors and shades headings', () => {
  const html = exportService.renderPrintDocument('# Title', {
    ...printStyle,
    headingStyle: 'shaded',
  });
  assert.match(html, /background: var\(--doc-accent-soft\)/);
});

test('renderPrintDocument only emits the page-break rule when pageBreakOnH1 is true (EARS 6)', () => {
  const withBreak = exportService.renderPrintDocument('# A\n\n# B', {
    ...printStyle,
    pageBreakOnH1: true,
  });
  const withoutBreak = exportService.renderPrintDocument('# A\n\n# B', {
    ...printStyle,
    pageBreakOnH1: false,
  });
  assert.match(withBreak, /h1:not\(:first-of-type\)/);
  assert.doesNotMatch(withoutBreak, /h1:not\(:first-of-type\)/);
});

test('renderPrintDocument links and tables read the palette accent color (EARS 7-8)', () => {
  const html = exportService.renderPrintDocument('text', printStyle);
  assert.match(html, /a \{ color: var\(--doc-accent\); text-decoration: underline; \}/);
  assert.match(html, /th, td \{[^}]*color: var\(--doc-accent\)/);
  assert.match(html, /pre \{[^}]*background: var\(--doc-accent-soft\)/);
});

test('HEADING_STYLES includes shaded-lined alongside the original four (claude/specs/style-step-sheet-layout.md EARS 4)', () => {
  assert.deepEqual(exportService.HEADING_STYLES, [
    'plain',
    'coloured',
    'shaded',
    'lined',
    'shaded-lined',
  ]);
});

test('renderPrintDocument headingStyle "shaded-lined" applies both the background and the bottom rule', () => {
  const html = exportService.renderPrintDocument('# Title', {
    ...printStyle,
    headingStyle: 'shaded-lined',
  });
  assert.match(html, /background: var\(--doc-accent-soft\)/);
  assert.match(html, /border-bottom: 2px solid var\(--doc-accent\)/);
});

test('renderPrintDocument CSS respects GFM table alignment instead of forcing every column left', () => {
  const html = exportService.renderPrintDocument('text', printStyle);
  assert.match(html, /th\[align='center'\], td\[align='center'\] \{ text-align: center; \}/);
  assert.match(html, /th\[align='right'\], td\[align='right'\] \{ text-align: right; \}/);
});

test('renderPrintDocument keeps its own white-page invariant and pageBreakOnH1/@page CSS, unaffected by renderStandaloneHtmlDocument (stage 17 §1)', () => {
  const pdfHtml = exportService.renderPrintDocument('# Title', {
    ...printStyle,
    colorPalette: 'red',
  });
  assert.match(pdfHtml, /background:\s*#ffffff/);
  assert.doesNotMatch(pdfHtml, /--doc-soft-text/);
  assert.doesNotMatch(pdfHtml, /--doc-page-bg/);
  assert.doesNotMatch(pdfHtml, /data-background-theme/);
});

// --- claude/specs/stages/13-code-table-neutral-styles.md ---

test('CODE_BLOCK_STYLES and TABLE_STYLES expose palette/neutral options (EARS 1)', () => {
  assert.deepEqual(exportService.CODE_BLOCK_STYLES, ['palette', 'grey']);
  assert.deepEqual(exportService.TABLE_STYLES, ['palette', 'black', 'palette-header']);
});

test('codeBlockStyle "palette" (default) uses accentSoft, unchanged from before this stage (EARS 2)', () => {
  const html = exportService.renderPrintDocument('```\ncode\n```', printStyle);
  assert.match(html, /pre \{[^}]*background: var\(--doc-accent-soft\)/);
});

test('codeBlockStyle "grey" forces a fixed background regardless of colorPalette (EARS 3)', () => {
  const html = exportService.renderPrintDocument('```\ncode\n```', {
    ...printStyle,
    colorPalette: 'red',
    codeBlockStyle: 'grey',
  });
  assert.match(html, /pre \{[^}]*background: #f5f5f5/);
  assert.doesNotMatch(html, /pre \{[^}]*background: var\(--doc-accent-soft\)/);
});

test('tableStyle "palette" (default) uses accent colors, unchanged from before this stage (EARS 4)', () => {
  const html = exportService.renderPrintDocument('text', printStyle);
  assert.match(html, /th, td \{ border: 1px solid var\(--doc-accent\)/);
  assert.match(html, /th \{ background: var\(--doc-accent-soft\)/);
});

test('tableStyle "black" forces fixed border/text/header colors regardless of colorPalette (EARS 5)', () => {
  const html = exportService.renderPrintDocument('text', {
    ...printStyle,
    colorPalette: 'red',
    tableStyle: 'black',
  });
  assert.match(html, /th, td \{ border: 1px solid #1a1a1a;[^}]*color: #1a1a1a/);
  assert.match(html, /th \{ background: #f5f5f5/);
});

// --- claude/specs/style-panel-expansion.md ---

test('tableStyle "palette-header" fixes border/text black but keeps the header background palette-tinted', () => {
  const html = exportService.renderPrintDocument('text', {
    ...printStyle,
    colorPalette: 'red',
    tableStyle: 'palette-header',
  });
  assert.match(html, /th, td \{ border: 1px solid #1a1a1a;[^}]*color: #1a1a1a/);
  assert.match(html, /th \{ background: var\(--doc-accent-soft\)/);
});

test('two more document-style presets are registered: manuscript, technical-manual', () => {
  assert.ok(exportService.STYLE_PRESETS.includes('manuscript'));
  assert.ok(exportService.STYLE_PRESETS.includes('technical-manual'));
  assert.deepEqual(presets.getPreset('document-style', 'manuscript'), {
    lineHeight: 2,
    margin: 1.25,
  });
  assert.deepEqual(presets.getPreset('document-style', 'technical-manual'), {
    lineHeight: 1.45,
    margin: 0.75,
  });
});

test('four more document-font presets are registered, including a monospace option', () => {
  for (const id of ['monospace', 'literary-serif', 'rounded-sans', 'compact-sans']) {
    assert.ok(exportService.FONT_PRESETS.includes(id), `expected ${id} to be registered`);
  }
  assert.match(presets.getPreset('document-font', 'monospace').fontFamily, /monospace/);
});
