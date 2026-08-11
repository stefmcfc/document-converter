// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way. One continuous scrollable panel: the whole
// document, no slide tabs or per-chunk navigation. data-style-preset drives the font/spacing
// CSS in index.css so the preview actually reflects the chosen style, not just a static look
// regardless of selection — mirrors how SlidePreview's theme-${theme} class works.
//
// data-format/data-font-preset/data-color-palette/data-heading-style/data-page-break-h1 drive
// the PDF/Word-only styling from claude/specs/document-style-options-pdf-docx.md — index.css
// scopes those rules to `:not([data-format='html'])` so the preview stays visually consistent
// with the format the user is about to export, without affecting the untouched HTML preview.
export default function DocumentPreview({
  html,
  format,
  stylePreset,
  fontPreset,
  colorPalette,
  headingStyle,
  pageBreakOnH1,
}) {
  return (
    <div
      className="document-preview"
      data-style-preset={stylePreset}
      data-format={format}
      data-font-preset={fontPreset}
      data-color-palette={colorPalette}
      data-heading-style={headingStyle}
      data-page-break-h1={pageBreakOnH1 ? 'true' : 'false'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
