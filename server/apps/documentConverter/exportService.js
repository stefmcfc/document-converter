// Document pipeline: self-contained HTML, document-style PDF (Puppeteer, continuous
// multi-page flow), and .docx via the AST builder. This is the "document-shaped" half of
// export — one continuous body, no slides, no speaker notes. The browser lifecycle is shared
// with slideDeck/exportService.js via shared/puppeteerBrowser.js (stage 7 hardening pass).
const { render } = require('../../shared/markdown');
const presets = require('../../shared/presets');
const { getBrowser, scheduleIdleShutdown } = require('../../shared/puppeteerBrowser');
const { buildAst } = require('./markdownAst');
const { buildDocx } = require('./docxBuilder');

presets.definePresetSet('document-style', {
  'formal-report': {
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: 'Georgia, "Times New Roman", serif',
    lineHeight: 1.6,
    margin: 1, // inches
  },
  'compact-outline': {
    headingFont: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    bodyFont: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    lineHeight: 1.3,
    margin: 0.5,
  },
  // claude/specs/style-panel-expansion.md §3 — double-spaced, wide margins, for review/markup.
  manuscript: {
    headingFont: '"Times New Roman", Georgia, serif',
    bodyFont: '"Times New Roman", Georgia, serif',
    lineHeight: 2,
    margin: 1.25,
  },
  // claude/specs/style-panel-expansion.md §3 — clear sans, moderate margins, for dense
  // heading/code/table-heavy content rather than prose.
  'technical-manual': {
    headingFont: 'Verdana, Geneva, sans-serif',
    bodyFont: 'Verdana, Geneva, sans-serif',
    lineHeight: 1.45,
    margin: 0.75,
  },
});

// PDF/.docx-only (claude/specs/document-style-options-pdf-docx.md §2.1). format: "html" keeps
// reading font from document-style above, untouched — these two axes are deliberately
// decoupled so this feature doesn't have to touch HTML's rendering path at all.
presets.definePresetSet('document-font', {
  'system-sans': { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  'classic-serif': { fontFamily: 'Georgia, "Times New Roman", serif' },
  'modern-serif': { fontFamily: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  'humanist-sans': { fontFamily: 'Calibri, Candara, "Segoe UI", Optima, sans-serif' },
  // claude/specs/style-panel-expansion.md §4 — four more, incl. one monospace. Document-body
  // font only; code blocks always use their own fixed monospace font regardless of this choice.
  monospace: { fontFamily: '"Consolas", "Courier New", monospace' },
  'literary-serif': { fontFamily: 'Garamond, "Book Antiqua", serif' },
  'rounded-sans': { fontFamily: 'Verdana, Geneva, sans-serif' },
  'compact-sans': { fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif' },
});

// Reproduces claude/specs/accent-palette-switcher.md §2's originally-authored table verbatim —
// deliberately NOT the client's live palettes.js, whose `default.accentSoft` was later
// overwritten to a gray page-background value for the app-chrome switcher's own unrelated job
// (see that spec's "Follow-up" section). A document's "light version of the palette" wants the
// genuine pale tint of the hue, same as the other nine palettes already have.
presets.definePresetSet('document-palette', {
  default: { accent: '#2563EB', accentSoft: '#EFF6FF' },
  teal: { accent: '#0F7A82', accentSoft: '#D2FAF7' },
  blue: { accent: '#2653EB', accentSoft: '#DCE7FD' },
  purple: { accent: '#8B2FD1', accentSoft: '#F1E5FC' },
  pink: { accent: '#D6266E', accentSoft: '#FCE4F1' },
  red: { accent: '#DC2626', accentSoft: '#FCE1DE' },
  orange: { accent: '#BE490A', accentSoft: '#FDEAD1' },
  amber: { accent: '#966C09', accentSoft: '#FDF3C6' },
  green: { accent: '#177D42', accentSoft: '#DBF6E3' },
  grey: { accent: '#4B5563', accentSoft: '#ECEDF0' },
});

// Not a preset set — a small fixed enum of visual treatments, not named bundles of properties.
// shaded-lined added by claude/specs/style-step-sheet-layout.md §5 — both effects together.
const HEADING_STYLES = ['plain', 'coloured', 'shaded', 'lined', 'shaded-lined'];

// claude/specs/stages/13-code-table-neutral-styles.md — palette-independent "neutral" fixed
// colors, not derived from document-palette at all.
const CODE_BLOCK_STYLES = ['palette', 'grey'];
// 'palette-header' added by claude/specs/style-panel-expansion.md §2 — border/text stay black
// like 'black', but the header background keeps the palette tint like 'palette'.
const TABLE_STYLES = ['palette', 'black', 'palette-header'];
const NEUTRAL_GREY = '#f5f5f5'; // the original pre-palette hardcoded pre/th background
const NEUTRAL_BLACK = '#1a1a1a'; // matches body text color, not pure #000000

// Per-tableStyle border+text color and header background, looked up in renderPrintDocument
// below. A third value made the old two-branch ternary pair awkward to extend cleanly.
const TABLE_BORDER_TEXT_COLOR = {
  palette: 'var(--doc-accent)',
  black: NEUTRAL_BLACK,
  'palette-header': NEUTRAL_BLACK,
};
const TABLE_HEADER_BACKGROUND = {
  palette: 'var(--doc-accent-soft)',
  black: NEUTRAL_GREY,
  'palette-header': 'var(--doc-accent-soft)',
};

const STYLE_PRESETS = presets.listPresets('document-style');
const FONT_PRESETS = presets.listPresets('document-font');
const PALETTE_PRESETS = presets.listPresets('document-palette');

// Resolves the raw ids/flags a PDF/.docx export needs into the concrete tokens the
// renderer/builder consume. format: "html" never calls this — renderDocumentDocument below
// keeps reading document-style's own headingFont/bodyFont directly, unaffected.
function resolvePrintStyle({
  stylePreset,
  fontPreset,
  colorPalette,
  headingStyle,
  pageBreakOnH1,
  codeBlockStyle,
  tableStyle,
}) {
  const layout = presets.getPreset('document-style', stylePreset);
  const font = presets.getPreset('document-font', fontPreset);
  const palette = presets.getPreset('document-palette', colorPalette);
  return {
    lineHeight: layout.lineHeight,
    margin: layout.margin,
    fontFamily: font.fontFamily,
    accent: palette.accent,
    accentSoft: palette.accentSoft,
    headingStyle,
    pageBreakOnH1,
    codeBlockStyle,
    tableStyle,
  };
}

// Same preset tokens drive all three formats (EARS 6): HTML/PDF read them as CSS custom
// properties below, .docx reads them directly in exportDocx.
function renderDocumentDocument(markdown, stylePreset) {
  const tokens = presets.getPreset('document-style', stylePreset);
  return `<!DOCTYPE html>
<html lang="en" data-style-preset="${stylePreset}">
<head>
<meta charset="utf-8">
<title>Document</title>
<style>
  :root {
    --heading-font: ${tokens.headingFont};
    --body-font: ${tokens.bodyFont};
    --line-height: ${tokens.lineHeight};
    --margin: ${tokens.margin}in;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0 auto;
    max-width: 50rem;
    padding: var(--margin);
    font-family: var(--body-font);
    line-height: var(--line-height);
    color: #1a1a1a;
    background: #ffffff;
  }
  h1, h2, h3, h4, h5, h6 { font-family: var(--heading-font); line-height: 1.25; }
  code, pre { font-family: "Courier New", monospace; }
  pre {
    background: #f5f5f5;
    margin: 1rem 0 1rem 1rem;
    padding: 1rem 1.25rem;
    border-radius: 0.375rem;
    overflow-x: auto;
  }
  blockquote {
    margin: 0 0 1rem;
    padding: 0.5rem 1rem;
    border-left: 3px solid #cccccc;
    background: #f9fafb;
    color: #4b5563;
  }
  img { max-width: 100%; }
  table { border-collapse: collapse; margin: 0 0 1rem; }
  th, td { border: 1px solid #cccccc; padding: 0.3rem 0.6rem; text-align: left; }
  th { background: #f3f4f6; font-weight: 600; }
  /* marked emits align="left|center|right" on th/td per the GFM table delimiter row
     (:---/:---:/---:) — an author stylesheet's text-align always beats that deprecated HTML
     attribute, so the blanket text-align: left above silently overrode every column's
     explicit alignment. These attribute-selector overrides let non-default alignment win
     without changing the (correct) left-aligned default for unmarked columns. */
  th[align='center'], td[align='center'] { text-align: center; }
  th[align='right'], td[align='right'] { text-align: right; }
  dt { font-style: italic; font-weight: 600; margin-top: 0.5rem; }
  dd { margin-left: 1.5rem; }
  /* marked-footnote marks its "Footnotes" heading sr-only (screen-reader-only) on the
     assumption the surrounding page design already sets the section apart visually. This is
     a standalone document, not a page with other visual cues, so show it as a real heading
     instead of hiding it. */
  .footnotes { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; font-size: 0.9rem; color: #4b5563; }
  .footnotes h2 { font-size: 1rem; margin: 0 0 0.5rem; }
  @media print {
    /* Page margins come from @page so content flows across pages naturally; the on-screen
       centering/padding would otherwise double up with them. */
    @page { margin: ${tokens.margin}in; }
    body { max-width: none; padding: 0; }
    pre, blockquote { break-inside: avoid; }
  }
</style>
</head>
<body>
${render(markdown)}
</body>
</html>`;
}

// Part 1 of claude/specs/document-style-options-pdf-docx.md — headings colored/shaded/lined by
// styleOptions.headingStyle (§2.4), using --doc-accent/--doc-accent-soft rather than
// renderDocumentDocument's --heading-font/--body-font names, deliberately: these are an
// unrelated concept from the app chrome's --ui-accent* and Slide Deck's own --accent, so they
// get their own custom-property names rather than leaning on cascade scoping to keep them
// apart (same precedent as accent-palette-switcher.md §3).
function headingStyleCss(headingStyle) {
  switch (headingStyle) {
    case 'coloured':
      return 'h1, h2, h3, h4, h5, h6 { color: var(--doc-accent); }';
    case 'shaded':
      return (
        'h1, h2, h3, h4, h5, h6 { color: var(--doc-accent); background: var(--doc-accent-soft); ' +
        'padding: 0.2em 0.5em; }'
      );
    case 'lined':
      return (
        'h1, h2, h3, h4, h5, h6 { color: var(--doc-accent); border-bottom: 2px solid var(--doc-accent); ' +
        'padding-bottom: 0.2em; }'
      );
    case 'shaded-lined':
      // Both effects together (claude/specs/style-step-sheet-layout.md §5) — same padding as
      // "shaded" plus the "lined" bottom rule, not a third bespoke look.
      return (
        'h1, h2, h3, h4, h5, h6 { color: var(--doc-accent); background: var(--doc-accent-soft); ' +
        'border-bottom: 2px solid var(--doc-accent); padding: 0.2em 0.5em; }'
      );
    default:
      return '';
  }
}

// PDF-only — used exclusively by exportPdf below. format: "html" keeps calling
// renderDocumentDocument above, entirely unmodified; this function's white-background
// invariant (§1) and palette/heading-style/page-break CSS deliberately do not leak into it.
function renderPrintDocument(markdown, styleOptions) {
  const tokens = resolvePrintStyle(styleOptions);
  // claude/specs/stages/13-code-table-neutral-styles.md — "grey"/"black" fully decouple these
  // elements from the palette, computed here (not in CSS) so the template below stays simple.
  const codeBlockBackground =
    tokens.codeBlockStyle === 'grey' ? NEUTRAL_GREY : 'var(--doc-accent-soft)';
  const tableColor = TABLE_BORDER_TEXT_COLOR[tokens.tableStyle];
  const tableHeaderBackground = TABLE_HEADER_BACKGROUND[tokens.tableStyle];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Document</title>
<style>
  :root {
    --doc-font: ${tokens.fontFamily};
    --doc-accent: ${tokens.accent};
    --doc-accent-soft: ${tokens.accentSoft};
    --line-height: ${tokens.lineHeight};
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    font-family: var(--doc-font);
    line-height: var(--line-height);
    color: #1a1a1a;
    background: #ffffff;
  }
  h1, h2, h3, h4, h5, h6 { font-family: var(--doc-font); line-height: 1.25; }
  ${headingStyleCss(tokens.headingStyle)}
  a { color: var(--doc-accent); text-decoration: underline; }
  code, pre { font-family: "Courier New", monospace; }
  pre {
    background: ${codeBlockBackground};
    margin: 1rem 0 1rem 1rem;
    padding: 1rem 1.25rem;
    border-radius: 0.375rem;
    overflow-x: auto;
    break-inside: avoid;
  }
  blockquote {
    margin: 0 0 1rem;
    padding: 0.5rem 1rem;
    border-left: 3px solid #cccccc;
    background: #f9fafb;
    color: #4b5563;
    break-inside: avoid;
  }
  img { max-width: 100%; }
  table { border-collapse: collapse; margin: 0 0 1rem; }
  th, td { border: 1px solid ${tableColor}; padding: 0.3rem 0.6rem; text-align: left; color: ${tableColor}; }
  th { background: ${tableHeaderBackground}; font-weight: 600; }
  /* See renderDocumentDocument's identical comment above — text-align: left above would
     otherwise silently override marked's align="center"/"right" from the GFM delimiter row. */
  th[align='center'], td[align='center'] { text-align: center; }
  th[align='right'], td[align='right'] { text-align: right; }
  dt { font-style: italic; font-weight: 600; margin-top: 0.5rem; }
  dd { margin-left: 1.5rem; }
  .footnotes { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; font-size: 0.9rem; color: #4b5563; }
  .footnotes h2 { font-size: 1rem; margin: 0 0 0.5rem; }
  @page { margin: ${tokens.margin}in; }
  ${tokens.pageBreakOnH1 ? 'h1:not(:first-of-type) { break-before: page; }' : ''}
</style>
</head>
<body>
${render(markdown)}
</body>
</html>`;
}

function exportDocx(markdown, styleOptions) {
  return buildDocx(buildAst(markdown), resolvePrintStyle(styleOptions));
}

async function exportPdf(markdown, styleOptions) {
  const browser = await getBrowser();
  let page;
  try {
    page = await browser.newPage();
    await page.setContent(renderPrintDocument(markdown, styleOptions), { waitUntil: 'load' });
    await page.emulateMediaType('print');
    // No preferCSSPageSize here (unlike the deck exporter): the document flows across
    // standard pages, it doesn't dictate them. Puppeteer returns a Uint8Array — wrap it.
    const pdf = await page.pdf({ printBackground: true });
    return Buffer.from(pdf);
  } finally {
    if (page) await page.close();
    scheduleIdleShutdown();
  }
}

module.exports = {
  STYLE_PRESETS,
  FONT_PRESETS,
  PALETTE_PRESETS,
  HEADING_STYLES,
  CODE_BLOCK_STYLES,
  TABLE_STYLES,
  renderDocumentDocument,
  renderPrintDocument,
  exportDocx,
  exportPdf,
};
