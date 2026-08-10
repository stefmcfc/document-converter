// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way. One continuous scrollable panel: the whole
// document, no slide tabs or per-chunk navigation. data-style-preset drives the font/spacing
// CSS in index.css so the preview actually reflects the chosen style, not just a static look
// regardless of selection — mirrors how SlidePreview's theme-${theme} class works.
export default function DocumentPreview({ html, stylePreset }) {
  return (
    <div
      className="document-preview"
      data-style-preset={stylePreset}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
