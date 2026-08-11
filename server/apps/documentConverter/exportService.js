// Document pipeline: self-contained HTML, document-style PDF (Puppeteer, continuous
// multi-page flow), and .docx via the AST builder. This is the "document-shaped" half of
// export — one continuous body, no slides, no speaker notes. The browser lifecycle
// (getBrowser/idle shutdown) mirrors slideDeck/exportService.js rather than sharing code —
// extracting it to shared/ is a stage-6 hardening candidate, per the spec.
const puppeteer = require('puppeteer');
const { render } = require('../../shared/markdown');
const presets = require('../../shared/presets');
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
});

const STYLE_PRESETS = presets.listPresets('document-style');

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

function exportDocx(markdown, stylePreset) {
  const tokens = presets.getPreset('document-style', stylePreset);
  return buildDocx(buildAst(markdown), tokens);
}

let browserPromise = null;

function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({ headless: 'shell' }).catch((err) => {
      browserPromise = null;
      throw err;
    });
  }
  return browserPromise;
}

let idleTimer = null;

function scheduleIdleShutdown() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    if (!browserPromise) return;
    const pending = browserPromise;
    browserPromise = null;
    const browser = await pending.catch(() => null);
    if (browser) await browser.close();
  }, 60 * 1000);
  idleTimer.unref();
}

async function exportPdf(markdown, stylePreset) {
  const browser = await getBrowser();
  clearTimeout(idleTimer);
  let page;
  try {
    page = await browser.newPage();
    await page.setContent(renderDocumentDocument(markdown, stylePreset), { waitUntil: 'load' });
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

module.exports = { STYLE_PRESETS, renderDocumentDocument, exportDocx, exportPdf };
