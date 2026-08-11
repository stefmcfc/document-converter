// Deck pipeline: PDF (Puppeteer) and interactive HTML slideshow, with optional speaker
// notes. This is the "deck-shaped" half of export — paginated, themed per deck, notes
// per-slide. The Document Converter app's export is a separate, document-shaped pipeline
// that shares none of this.
const puppeteer = require('puppeteer');
const { render } = require('../../shared/markdown');
const presets = require('../../shared/presets');

presets.definePresetSet('deck-theme', {
  light: { background: '#ffffff', foreground: '#1a1a1a', accent: '#2563eb' },
  dark: { background: '#111827', foreground: '#f3f4f6', accent: '#60a5fa' },
  gradient: {
    background: 'linear-gradient(135deg, #4338ca, #db2777)',
    foreground: '#ffffff',
    accent: '#fde047',
  },
});

const THEMES = presets.listPresets('deck-theme');

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function themeStyle(theme) {
  const tokens = presets.getPreset('deck-theme', theme);
  return `--bg:${tokens.background};--fg:${tokens.foreground};--accent:${tokens.accent};`;
}

function slideArticle(slide, index) {
  const titleHtml = slide.title ? `<h1 class="slide-title">${escapeHtml(slide.title)}</h1>` : '';
  return (
    `<article class="slide" data-slide="${index + 1}">` +
    `${titleHtml}<div class="slide-body">${render(slide.content)}</div>` +
    `</article>`
  );
}

function notesPage(slide, index) {
  const title = slide.title ? `Notes — ${escapeHtml(slide.title)}` : `Notes — Slide ${index + 1}`;
  return (
    `<article class="slide notes-page" data-slide="${index + 1}">` +
    `<h1 class="notes-title">${title}</h1>` +
    `<div class="notes-body">${render(slide.notes)}</div>` +
    `</article>`
  );
}

function renderDeckDocument(slides, theme, { includeNotes = false } = {}) {
  const body = slides
    .map((slide, index) => {
      const article = slideArticle(slide, index);
      const hasNotes = typeof slide.notes === 'string' && slide.notes.trim() !== '';
      if (includeNotes && hasNotes) return article + notesPage(slide, index);
      return article;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html data-theme="${theme}">
<head>
<meta charset="utf-8">
<title>Slide Deck</title>
<style>
  :root { ${themeStyle(theme)} }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: var(--bg); color: var(--fg); }
  .slide { display: none; width: 100vw; height: 100vh; padding: 6vw; overflow: auto; }
  .slide.active { display: flex; flex-direction: column; justify-content: center; }
  .slide-title { color: var(--accent); }
  /* Code blocks are a fixed-light "island" regardless of theme, not theme-tinted — the
     dark/gradient themes' light --fg text color would be unreadable against a light-gray
     box. Mirrors client/src/index.css's .slide-preview pre so preview and export match. */
  .slide-body pre {
    margin: 1rem 0 1rem 1rem;
    padding: 1rem 1.25rem;
    background: #f5f5f5;
    color: #1a1a1a;
    border-radius: 0.375rem;
    overflow-x: auto;
    font-family: "Courier New", monospace;
  }
  .counter { position: fixed; bottom: 1rem; right: 1.5rem; opacity: 0.7; font-size: 0.9rem; }
  .notes-panel { display: none; position: fixed; left: 0; right: 0; bottom: 0; max-height: 30vh;
    overflow: auto; background: rgba(0,0,0,0.85); color: #fff; padding: 1rem 1.5rem; }
  .notes-panel.visible { display: block; }
  @media print {
    .slide { display: block !important; height: auto; min-height: 100vh; page-break-after: always; }
    .counter, .notes-panel { display: none !important; }
  }
</style>
</head>
<body>
${body}
<div class="counter" id="counter"></div>
<div class="notes-panel" id="notesPanel"></div>
<script>
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide:not(.notes-page)'));
  var notesById = {};
  Array.prototype.forEach.call(document.querySelectorAll('.notes-page'), function (page) {
    notesById[page.getAttribute('data-slide')] = page.querySelector('.notes-body').innerHTML;
  });
  var total = slides.length;
  var current = 1;
  var notesVisible = false;

  function updateNotesPanel() {
    var panel = document.getElementById('notesPanel');
    if (!notesVisible) { panel.classList.remove('visible'); return; }
    panel.innerHTML = notesById[current] || '<em>No notes for this slide.</em>';
    panel.classList.add('visible');
  }

  function show(n) {
    if (n < 1 || n > total) return;
    current = n;
    slides.forEach(function (s) { s.classList.remove('active'); });
    slides[n - 1].classList.add('active');
    document.getElementById('counter').textContent = n + ' / ' + total;
    updateNotesPanel();
    if (location.hash !== '#' + n) location.hash = '#' + n;
  }

  function fromHash() {
    var n = parseInt(location.hash.slice(1), 10);
    return n >= 1 && n <= total ? n : 1;
  }

  window.addEventListener('hashchange', function () { show(fromHash()); });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === ' ') {
      show(current + 1);
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      show(current - 1);
    } else if (event.key === 'Home') {
      show(1);
    } else if (event.key === 'End') {
      show(total);
    } else if (event.key === 'n' || event.key === 'N') {
      notesVisible = !notesVisible;
      updateNotesPanel();
    }
  });

  document.addEventListener('click', function (event) {
    if (event.target.closest('a')) return;
    show(current + 1);
  });

  show(fromHash());
})();
</script>
</body>
</html>`;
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

async function exportPdf(slides, theme, options) {
  const browser = await getBrowser();
  clearTimeout(idleTimer);
  let page;
  try {
    page = await browser.newPage();
    await page.setContent(renderDeckDocument(slides, theme, options), { waitUntil: 'load' });
    await page.emulateMediaType('print');
    // Puppeteer returns a Uint8Array, not a Node Buffer — wrap it, since callers (and their
    // .toString(encoding) / res.send expectations) assume a real Buffer.
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    return Buffer.from(pdf);
  } finally {
    if (page) await page.close();
    scheduleIdleShutdown();
  }
}

module.exports = { THEMES, renderDeckDocument, exportPdf };
