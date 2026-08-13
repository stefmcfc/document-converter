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

// All three formats read font from here now (claude/specs/document-style-options-pdf-docx.md
// §2.1 for PDF/.docx; claude/specs/html-dark-mode-theme.md §2 brought format: "html" to parity
// with them). document-style's own headingFont/bodyFont fields (above) are unused by every
// format at this point — kept only because lineHeight/margin still live on that same preset
// set and every exporter reads that pair from it.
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
//
// accentDark/accentSoftDark/softText/softTextDark (claude/specs/html-dark-mode-theme.md §3) are
// HTML-only dark-surface tokens, reproducing claude/specs/all-palettes-light-dark.html's
// contrast-verified values (>=4.8:1 against their background) verbatim. PDF/.docx ignore them
// entirely (resolvePrintStyle below never reads the *Dark/softText* fields) — same "shared
// registry, format ignores what it doesn't need" precedent as every other field on this preset
// set.
presets.definePresetSet('document-palette', {
  default: {
    accent: '#2563EB',
    accentSoft: '#EFF6FF',
    accentDark: '#5082EF',
    accentSoftDark: '#1A2F5B',
    softText: '#3366D6',
    softTextDark: '#839DD5',
  },
  teal: {
    accent: '#0F7A82',
    accentSoft: '#D2FAF7',
    accentDark: '#12949E',
    accentSoftDark: '#1A565B',
    softText: '#1B747B',
    softTextDark: '#8CD1D6',
  },
  blue: {
    accent: '#2653EB',
    accentSoft: '#DCE7FD',
    accentDark: '#5E7FF0',
    accentSoftDark: '#1A295B',
    softText: '#3358D6',
    softTextDark: '#8396D5',
  },
  purple: {
    accent: '#8B2FD1',
    accentSoft: '#F1E5FC',
    accentDark: '#AB69DE',
    accentSoftDark: '#3F1A5B',
    softText: '#8A40C1',
    softTextDark: '#AF8BCB',
  },
  pink: {
    accent: '#D6266E',
    accentSoft: '#FCE4F1',
    accentDark: '#E0528C',
    accentSoftDark: '#5B1A35',
    softText: '#B53368',
    softTextDark: '#D08BA7',
  },
  red: {
    accent: '#DC2626',
    accentSoft: '#FCE1DE',
    accentDark: '#E45656',
    accentSoftDark: '#5B1A1A',
    softText: '#B73131',
    softTextDark: '#D18C8C',
  },
  orange: {
    accent: '#BE490A',
    accentSoft: '#FDEAD1',
    accentDark: '#E6580C',
    accentSoftDark: '#5B311A',
    softText: '#A74C1B',
    softTextDark: '#D99F7F',
  },
  amber: {
    accent: '#966C09',
    accentSoft: '#FDF3C6',
    accentDark: '#AD7D0A',
    accentSoftDark: '#5B481A',
    softText: '#856417',
    softTextDark: '#D8BD7E',
  },
  green: {
    accent: '#177D42',
    accentSoft: '#DBF6E3',
    accentDark: '#1C9951',
    accentSoftDark: '#1A5B36',
    softText: '#227746',
    softTextDark: '#9AD5B3',
  },
  grey: {
    accent: '#4B5563',
    accentSoft: '#ECEDF0',
    accentDark: '#6888B6',
    accentSoftDark: '#2C3849',
    softText: '#516887',
    softTextDark: '#98A7BB',
  },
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

// claude/specs/html-dark-mode-theme.md §4 — HTML-only. PDF keeps its own hardcoded white-page
// invariant (document-style-options-pdf-docx.md §1) and never reads this.
const BACKGROUND_THEMES = ['light', 'dark', 'sepia', 'system-auto', 'transparent'];

// Fixed page background for backgroundTheme "dark", same across every colorPalette (spec §3).
const DARK_SURFACE_BG = '#19181D';
// General body-text ink for a dark page — spec §3.2's inference: same value as the table
// header's dark ink (both are "light ink for a dark surface"), named separately for clarity.
const BODY_INK_DARK = '#F3F1F6';
// Dark-surface counterparts of NEUTRAL_GREY/NEUTRAL_BLACK, needed because codeBlockStyle "grey"
// and tableStyle "black"/"palette-header" are fixed, palette-independent neutrals authored for
// a white page — unchanged, they'd be unreadable against DARK_SURFACE_BG. Proposed values, not
// contrast-verified the way the palette-driven tokens above are (spec §3.1's open question).
const NEUTRAL_GREY_DARK = '#2A2930';
const TABLE_INK_DARK = '#F3F1F6';
// Sepia has no authored hex pair in the source spec (spec §4's open question) — a conventional
// warm-paper placeholder.
const SEPIA_BG = '#F4ECD8';
const SEPIA_INK = '#3B2F1E';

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

// Resolves the raw ids/flags PDF/.docx/HTML all need into the concrete tokens the
// renderer/builder consume. Renderer-agnostic on purpose (claude/specs/html-dark-mode-theme.md
// §2) — both renderPrintDocument and renderStandaloneHtmlDocument below call this; HTML layers
// its own dark-surface/backgroundTheme resolution on top (resolveSurfaceTokens/backgroundTokens),
// since accent/accentSoft here are always the *light*-surface values.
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

// claude/specs/html-dark-mode-theme.md §3 — accent/accentSoft/softText for either surface family
// of one palette entry.
function resolveSurfaceTokens(palette, dark) {
  return {
    accent: dark ? palette.accentDark : palette.accent,
    accentSoft: dark ? palette.accentSoftDark : palette.accentSoft,
    softText: dark ? palette.softTextDark : palette.softText,
  };
}

// claude/specs/html-dark-mode-theme.md §4 — page background/body-ink pair per backgroundTheme.
// "system-auto" resolves to the light pair here; its dark pair is layered on separately via a
// prefers-color-scheme media block (see renderStandaloneHtmlDocument).
function backgroundTokens(backgroundTheme) {
  switch (backgroundTheme) {
    case 'dark':
      return { pageBg: DARK_SURFACE_BG, bodyInk: BODY_INK_DARK };
    case 'sepia':
      return { pageBg: SEPIA_BG, bodyInk: SEPIA_INK };
    case 'transparent':
      return { pageBg: 'transparent', bodyInk: NEUTRAL_BLACK };
    default:
      return { pageBg: '#ffffff', bodyInk: NEUTRAL_BLACK };
  }
}

// tableStyle "palette" always reads the (already surface-resolved) accent custom property;
// "black"/"palette-header" use a fixed neutral ink that needs its own dark counterpart (§3.1) —
// unlike renderPrintDocument's TABLE_BORDER_TEXT_COLOR, which only ever targets a white page.
function tableInkColor(tableStyle, dark) {
  if (tableStyle === 'palette') return 'var(--doc-accent)';
  return dark ? TABLE_INK_DARK : NEUTRAL_BLACK;
}

function tableHeaderBg(tableStyle, dark) {
  if (tableStyle === 'black') return dark ? NEUTRAL_GREY_DARK : NEUTRAL_GREY;
  return 'var(--doc-accent-soft)'; // "palette" and "palette-header" both keep the tinted header
}

function codeBlockBackgroundColor(codeBlockStyle, dark) {
  if (codeBlockStyle !== 'grey') return 'var(--doc-accent-soft)';
  return dark ? NEUTRAL_GREY_DARK : NEUTRAL_GREY;
}

// claude/specs/html-dark-mode-theme.md §2/§4/§5 — replaces the old fixed-color
// renderDocumentDocument. Shares resolvePrintStyle/headingStyleCss with renderPrintDocument
// (PDF) below, so format: "html" now gets the same palette/code-block/table/heading-style
// parity PDF already had, plus backgroundTheme's light/dark/sepia/system-auto/transparent
// resolution on top. Deliberately does not touch renderPrintDocument/exportPdf/.docx — PDF's
// own white-page invariant (document-style-options-pdf-docx.md §1) is untouched.
function renderStandaloneHtmlDocument(markdown, styleOptions) {
  const { stylePreset, colorPalette, backgroundTheme } = styleOptions;
  const tokens = resolvePrintStyle(styleOptions);
  const palette = presets.getPreset('document-palette', colorPalette);
  const isDark = backgroundTheme === 'dark';
  const isSystemAuto = backgroundTheme === 'system-auto';
  const surface = resolveSurfaceTokens(palette, isDark);
  const { pageBg, bodyInk } = backgroundTokens(backgroundTheme);

  const codeBlockBackground = codeBlockBackgroundColor(tokens.codeBlockStyle, isDark);
  // "grey" keeps inheriting the body ink (matches PDF's behavior); "palette" gets its own
  // theme-resolved text color, new for HTML only (spec §3 — softText has no PDF/.docx use).
  const codeBlockColor = tokens.codeBlockStyle === 'grey' ? 'inherit' : 'var(--doc-soft-text)';
  const tableColor = tableInkColor(tokens.tableStyle, isDark);
  const tableHeaderBackground = tableHeaderBg(tokens.tableStyle, isDark);
  // Blockquotes/footnotes aren't in the source spec's dark-token list, but leaving them
  // hardcoded light would render a bright box on a near-black page — extending the same
  // light/dark split to them rather than shipping a visibly broken dark theme.
  const blockquoteBg = isDark ? NEUTRAL_GREY_DARK : '#f9fafb';
  const blockquoteColor = isDark ? BODY_INK_DARK : '#4b5563';
  const blockquoteBorder = isDark ? '#3a3940' : '#cccccc';
  const footnoteBorder = isDark ? '#3a3940' : '#e5e7eb';
  const footnoteColor = isDark ? '#c7c5cc' : '#4b5563';

  const rootVars = (surfaceTokens, bg, ink) => `
    --doc-font: ${tokens.fontFamily};
    --doc-accent: ${surfaceTokens.accent};
    --doc-accent-soft: ${surfaceTokens.accentSoft};
    --doc-soft-text: ${surfaceTokens.softText};
    --doc-page-bg: ${bg};
    --doc-body-ink: ${ink};
    --line-height: ${tokens.lineHeight};
    --margin: ${tokens.margin}in;`;

  // "system-auto" (§5) ships both token sets: the light set in :root, the dark set re-declared
  // inside a prefers-color-scheme media query — the browser switches live, no JS needed.
  const darkMediaBlock = isSystemAuto
    ? `
  @media (prefers-color-scheme: dark) {
    :root {${rootVars(resolveSurfaceTokens(palette, true), DARK_SURFACE_BG, BODY_INK_DARK)}
    }
  }`
    : '';

  return `<!DOCTYPE html>
<html lang="en" data-style-preset="${stylePreset}" data-background-theme="${backgroundTheme}">
<head>
<meta charset="utf-8">
<title>Document</title>
<style>
  :root {${rootVars(surface, pageBg, bodyInk)}
  }${darkMediaBlock}
  * { box-sizing: border-box; }
  body {
    margin: 0 auto;
    max-width: 50rem;
    padding: var(--margin);
    font-family: var(--doc-font);
    line-height: var(--line-height);
    color: var(--doc-body-ink);
    background: var(--doc-page-bg);
  }
  h1, h2, h3, h4, h5, h6 { font-family: var(--doc-font); line-height: 1.25; }
  ${headingStyleCss(tokens.headingStyle)}
  a { color: var(--doc-accent); text-decoration: underline; }
  code, pre { font-family: "Courier New", monospace; }
  pre {
    background: ${codeBlockBackground};
    color: ${codeBlockColor};
    margin: 1rem 0 1rem 1rem;
    padding: 1rem 1.25rem;
    border-radius: 0.375rem;
    overflow-x: auto;
  }
  blockquote {
    margin: 0 0 1rem;
    padding: 0.5rem 1rem;
    border-left: 3px solid ${blockquoteBorder};
    background: ${blockquoteBg};
    color: ${blockquoteColor};
  }
  img { max-width: 100%; }
  table { border-collapse: collapse; margin: 0 0 1rem; }
  th, td { border: 1px solid ${tableColor}; padding: 0.3rem 0.6rem; text-align: left; color: ${tableColor}; }
  th { background: ${tableHeaderBackground}; font-weight: 600; }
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
  .footnotes { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid ${footnoteBorder}; font-size: 0.9rem; color: ${footnoteColor}; }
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
// styleOptions.headingStyle (§2.4), using --doc-accent/--doc-accent-soft, deliberately an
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

// PDF-only — used exclusively by exportPdf below. renderStandaloneHtmlDocument above shares
// resolvePrintStyle/headingStyleCss with this function but is otherwise independent; this
// function's white-background invariant (document-style-options-pdf-docx.md §1) and
// pageBreakOnH1/@page CSS deliberately do not leak into HTML's renderer, and HTML's
// backgroundTheme/dark-surface tokens (claude/specs/html-dark-mode-theme.md) never reach here.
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
  /* See renderStandaloneHtmlDocument's identical comment above — text-align: left above would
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
  BACKGROUND_THEMES,
  renderStandaloneHtmlDocument,
  renderPrintDocument,
  exportDocx,
  exportPdf,
};
