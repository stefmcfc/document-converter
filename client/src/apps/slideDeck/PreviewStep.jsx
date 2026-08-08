import { useState } from 'react';
import SlidePreview from './SlidePreview';
import ThemeSelector from './ThemeSelector';

export default function PreviewStep({
  slides,
  onSlidesChange,
  theme,
  onThemeChange,
  onRenderMarkdown,
  onContinue,
  onPresent,
}) {
  const [selectedId, setSelectedId] = useState(slides[0].id);
  const selected = slides.find((s) => s.id === selectedId) || slides[0];

  function updateSlide(id, patch) {
    onSlidesChange(slides.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  async function handleBlur() {
    const html = await onRenderMarkdown(selected.content);
    updateSlide(selected.id, { html });
  }

  return (
    <section className="panel">
      <h2>Preview</h2>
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
      <label>
        Slide content
        <textarea
          value={selected.content}
          onChange={(event) => updateSlide(selected.id, { content: event.target.value })}
          onBlur={handleBlur}
          rows={10}
        />
      </label>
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
