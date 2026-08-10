import { useState } from 'react';
import EnhanceControls from '../../shared/EnhanceControls';
import SlidePreview from './SlidePreview';

const MODES = [
  { value: 'improve', label: 'Improve wording' },
  { value: 'expand', label: 'Expand bullets' },
  { value: 'notes', label: 'Generate speaker notes' },
];

const FORMAT_LABELS = { pdf: 'PDF', html: 'HTML' };

// Step 4 of 4: the one do-everything step (spec: claude/specs/app-flow-rework.md §3) — edit
// slides, enhance them with AI, and export, all using the format/theme chosen in steps 2-3.
// Enhance/revert semantics (per-slide snapshot + per-slide and revert-all) are unchanged
// from the old dedicated Enhance step. Export no longer offers its own format/theme pickers.
export default function EditExportStep({
  slides,
  onSlidesChange,
  theme,
  onRenderMarkdown,
  format,
  includeNotesPref,
  onEnhance,
  onExport,
  enhancementAvailable,
  onBackToFormat,
}) {
  const [selectedId, setSelectedId] = useState(slides[0].id);
  const selected = slides.find((slide) => slide.id === selectedId) || slides[0];
  const [originals, setOriginals] = useState({});
  const [enhanceBusy, setEnhanceBusy] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  function updateSlide(id, patch) {
    onSlidesChange(slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)));
  }

  async function handleBlur() {
    const html = await onRenderMarkdown(selected.content);
    updateSlide(selected.id, { html });
  }

  async function handleEnhance(mode) {
    setEnhanceBusy(mode);
    setError(null);
    try {
      const snapshot = {};
      for (const slide of slides) {
        if (!(slide.id in originals)) snapshot[slide.id] = slide;
      }
      const enhanced = await onEnhance(slides, mode);
      onSlidesChange(enhanced);
      setOriginals((prev) => ({ ...snapshot, ...prev }));
    } catch (err) {
      setError(err.message);
    } finally {
      setEnhanceBusy(null);
    }
  }

  function revert(id) {
    const original = originals[id];
    if (!original) return;
    onSlidesChange(slides.map((slide) => (slide.id === id ? original : slide)));
    setOriginals((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function revertAll() {
    onSlidesChange(slides.map((slide) => originals[slide.id] || slide));
    setOriginals({});
  }

  const revertibleCount = Object.keys(originals).length;
  const hasNotes = slides.some(
    (slide) => typeof slide.notes === 'string' && slide.notes.trim() !== ''
  );

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const blob = await onExport(includeNotesPref && hasNotes);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `slide-deck.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBackToFormat}>
        ← Change format/style
      </button>
      <h2>Edit &amp; Export</h2>
      <p className="format-style-summary">
        Exporting as <strong>{FORMAT_LABELS[format]}</strong> · <strong>{theme}</strong> theme
      </p>

      {!enhancementAvailable && <p>AI enhancement is unavailable — no provider is configured.</p>}
      {enhancementAvailable && (
        <EnhanceControls
          modes={MODES}
          onEnhance={handleEnhance}
          onRevertAll={revertAll}
          revertibleCount={revertibleCount}
          busy={enhanceBusy}
        />
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {revertibleCount > 0 && (
        // Only lists slides that actually have a pending revert — the slide-nav tabs below
        // already show every slide's title, so listing all of them here too (as the old,
        // separate Enhance step did) would just duplicate them.
        <ul className="enhance-slide-list">
          {slides
            .filter((slide) => originals[slide.id])
            .map((slide) => (
              <li key={slide.id}>
                {slide.title || `Slide ${slide.id}`}
                <button type="button" onClick={() => revert(slide.id)}>
                  Revert
                </button>
              </li>
            ))}
        </ul>
      )}

      <div className="slide-nav" role="tablist" aria-label="Slides">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={slide.id === selected.id}
            onClick={() => setSelectedId(slide.id)}
          >
            {slide.title || `Slide ${index + 1}`}
          </button>
        ))}
      </div>
      <SlidePreview slide={selected} theme={theme} />
      <label>
        Slide content
        <textarea
          value={selected.content}
          onChange={(event) => updateSlide(selected.id, { content: event.target.value })}
          onBlur={handleBlur}
          rows={10}
        />
      </label>

      {includeNotesPref && !hasNotes && (
        <p className="notes-checkbox-hint">
          Notes will be included if generated — none exist yet. Try "Generate speaker notes" above.
        </p>
      )}

      <button type="button" onClick={handleExport} disabled={exporting}>
        {exporting ? 'Exporting…' : `Download ${FORMAT_LABELS[format]}`}
      </button>
    </section>
  );
}
