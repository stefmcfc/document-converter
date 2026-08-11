import StylePresetSelector from './StylePresetSelector';
import FontPresetSelector from './FontPresetSelector';
import ColorPaletteSelector from './ColorPaletteSelector';
import HeadingStyleSelector from './HeadingStyleSelector';
import DocumentPreview from './DocumentPreview';

// Step 3 of 4: style + read-only preview. No editable textarea here — editing is step 4's
// job (spec: claude/specs/app-flow-rework.md §3), so a change made here can't be silently
// discarded by navigating on to pick a style.
//
// Font/color-palette/heading-style/page-break controls
// (claude/specs/document-style-options-pdf-docx.md) only apply to PDF/Word — when format is
// "html" this step looks exactly as it did before that spec, just the style-preset picker.
export default function StyleStep({
  format,
  stylePreset,
  onStylePresetChange,
  fontPreset,
  onFontPresetChange,
  colorPalette,
  onColorPaletteChange,
  headingStyle,
  onHeadingStyleChange,
  pageBreakOnH1,
  onPageBreakOnH1Change,
  html,
  onBack,
  onContinue,
}) {
  const showPrintOptions = format === 'docx' || format === 'pdf';

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose a style</h2>
      <StylePresetSelector stylePreset={stylePreset} onChange={onStylePresetChange} />
      {showPrintOptions && (
        <>
          <FontPresetSelector fontPreset={fontPreset} onChange={onFontPresetChange} />
          <ColorPaletteSelector colorPalette={colorPalette} onChange={onColorPaletteChange} />
          <HeadingStyleSelector headingStyle={headingStyle} onChange={onHeadingStyleChange} />
          <label className="page-break-toggle">
            <input
              type="checkbox"
              checked={pageBreakOnH1}
              onChange={(event) => onPageBreakOnH1Change(event.target.checked)}
            />
            Start a new page at each top-level heading
          </label>
        </>
      )}
      <DocumentPreview
        html={html}
        format={format}
        stylePreset={stylePreset}
        fontPreset={fontPreset}
        colorPalette={colorPalette}
        headingStyle={headingStyle}
        pageBreakOnH1={pageBreakOnH1}
      />
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
