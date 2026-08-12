// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way. One continuous scrollable panel: the whole
// document, no slide tabs or per-chunk navigation. data-style-preset drives the font/spacing
// CSS in index.css so the preview actually reflects the chosen style, not just a static look
// regardless of selection — mirrors how SlidePreview's theme-${theme} class works.
//
// data-output-type/data-font-preset/data-color-palette/data-heading-style/data-page-break-h1
// drive the PDF/Word-only styling from claude/specs/document-style-options-pdf-docx.md —
// index.css scopes those rules to `:not([data-output-type='html'])` so the preview stays
// visually consistent with what's about to be exported, without affecting the untouched HTML
// preview. `outputType` is "document" | "html" (claude/specs/document-converter-merge-docx-
// pdf-flow.md) — Word and PDF are visually identical here, so there's nothing to distinguish
// between them until the actual download click.
export default function DocumentPreview({
  html,
  outputType,
  stylePreset,
  fontPreset,
  colorPalette,
  codeBlockStyle,
  tableStyle,
  headingStyle,
  pageBreakOnH1,
}) {
  return (
    <div
      className="document-preview"
      data-style-preset={stylePreset}
      data-output-type={outputType}
      data-font-preset={fontPreset}
      data-color-palette={colorPalette}
      data-code-block-style={codeBlockStyle}
      data-table-style={tableStyle}
      data-heading-style={headingStyle}
      data-page-break-h1={pageBreakOnH1 ? 'true' : 'false'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
