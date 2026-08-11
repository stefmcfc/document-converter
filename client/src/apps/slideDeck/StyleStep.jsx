import { useState } from 'react';
import ThemeSelector from './ThemeSelector';
import SlidePreview from './SlidePreview';

// Step 3 of 4: theme + read-only preview, browsable via the slide tabs. No editable
// textarea here — editing is step 4's job (spec: claude/specs/app-flow-rework.md §3).
// Present lives here rather than the edit step: presenting is a viewing action, not editing.
export default function StyleStep({ slides, theme, onThemeChange, onPresent, onBack, onContinue }) {
  const [selectedId, setSelectedId] = useState(slides[0].id);
  const selected = slides.find((slide) => slide.id === selectedId) || slides[0];

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose a style</h2>
      <ThemeSelector theme={theme} onChange={onThemeChange} />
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
      <div className="preview-actions">
        <button type="button" onClick={() => onPresent(selected.id)}>
          ▶ Present
        </button>
        <button type="button" onClick={onContinue}>
          Continue
        </button>
      </div>
    </section>
  );
}
