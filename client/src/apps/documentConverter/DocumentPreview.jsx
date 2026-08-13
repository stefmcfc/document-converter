// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way. One continuous scrollable panel: the whole
// document, no slide tabs or per-chunk navigation. data-style-preset drives the font/spacing
// CSS in index.css so the preview actually reflects the chosen style, not just a static look
// regardless of selection — mirrors how SlidePreview's theme-${theme} class works.
//
// data-output-type/data-font-preset/data-color-palette/data-heading-style drive the
// palette/font/heading/code-block/table styling from claude/specs/document-style-options-pdf-docx.md
// — introduced PDF/Word-only, index.css now applies these rules to every outputType
// (claude/specs/html-dark-mode-theme.md §2 brought "html" to parity). data-page-break-h1 stays
// gated to document (PDF/Word) in index.css — pagination has no on-screen meaning.
// data-background-theme drives HTML-only dark/sepia/etc. preview CSS (html-dark-mode-theme.md
// §4) so the preview stays visually consistent with what's about to be exported. `outputType`
// is "document" | "html" (claude/specs/document-converter-merge-docx-pdf-flow.md) — Word and
// PDF are visually identical here, so there's nothing to distinguish between them until the
// actual download click.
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
  backgroundTheme,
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
      data-background-theme={backgroundTheme}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
