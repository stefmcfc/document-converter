// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way.
export default function SlidePreview({ slide, theme = 'light' }) {
  return (
    <div className={`slide-preview theme-${theme}`}>
      {slide.title && <h2>{slide.title}</h2>}
      <div className="slide-body" dangerouslySetInnerHTML={{ __html: slide.html }} />
    </div>
  );
}
