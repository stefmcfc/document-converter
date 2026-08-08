import { useState } from 'react';
import EnhanceControls from '../../shared/EnhanceControls';

const MODES = [
  { value: 'improve', label: 'Improve wording' },
  { value: 'expand', label: 'Expand bullets' },
  { value: 'notes', label: 'Generate speaker notes' },
];

export default function EnhanceStep({
  slides,
  onSlidesChange,
  onEnhance,
  onContinue,
  enhancementAvailable,
}) {
  const [originals, setOriginals] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  async function handleEnhance(mode) {
    setBusy(mode);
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
      setBusy(null);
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

  return (
    <section className="panel">
      <h2>Enhance</h2>
      {!enhancementAvailable && <p>AI enhancement is unavailable — no provider is configured.</p>}
      {enhancementAvailable && (
        <EnhanceControls
          modes={MODES}
          onEnhance={handleEnhance}
          onRevertAll={revertAll}
          revertibleCount={revertibleCount}
          busy={busy}
        />
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="enhance-slide-list">
        {slides.map((slide) => (
          <li key={slide.id}>
            {slide.title || `Slide ${slide.id}`}
            {originals[slide.id] && (
              <button type="button" onClick={() => revert(slide.id)}>
                Revert
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
