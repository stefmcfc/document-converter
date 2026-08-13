import { useState } from 'react';
import StyleOptionsPanel from './StyleOptionsPanel';
import StyleSheet from './StyleSheet';
import DocumentPreview from './DocumentPreview';

// Step 3 of 4: style + read-only preview. No editable textarea here — editing is step 4's
// job (spec: claude/specs/app-flow-rework.md §3), so a change made here can't be silently
// discarded by navigating on to pick a style.
//
// Font/color-palette/heading-style controls (claude/specs/document-style-options-pdf-docx.md)
// now apply to every outputType — claude/specs/html-dark-mode-theme.md §2 brought "html" to
// parity with "document" (Word/PDF, claude/specs/document-converter-merge-docx-pdf-flow.md).
// Page-break is still document-only (pagination has no meaning on screen); backgroundTheme is
// html-only (PDF/.docx have no background concept).
//
// Always the "sheet" layout — StyleOptionsPanel lives in a dismissible right-side drawer so
// the preview gets the full step to itself. The alternative "classic" (inline) layout and its
// visible toggle were removed (claude/specs/stages/16-remove-classic-style-layout.md) once the
// growing option count (claude/specs/style-panel-expansion.md) made the inline stack too
// cluttered to keep as a real alternative — this was the explicitly deferred follow-up call
// from claude/specs/style-step-sheet-layout.md §2.
export default function StyleStep({
  outputType,
  stylePreset,
  onStylePresetChange,
  fontPreset,
  onFontPresetChange,
  colorPalette,
  onColorPaletteChange,
  codeBlockStyle,
  onCodeBlockStyleChange,
  tableStyle,
  onTableStyleChange,
  headingStyle,
  onHeadingStyleChange,
  pageBreakOnH1,
  onPageBreakOnH1Change,
  backgroundTheme,
  onBackgroundThemeChange,
  html,
  onBack,
  onContinue,
}) {
  // Starts open — configuring style is this step's entire purpose, so starting closed would
  // just cost an extra click for the common case (claude/specs/style-step-sheet-layout.md §7).
  const [sheetOpen, setSheetOpen] = useState(true);

  const showPrintOptions = outputType === 'document';
  const panelProps = {
    showPrintOptions,
    stylePreset,
    onStylePresetChange,
    fontPreset,
    onFontPresetChange,
    colorPalette,
    onColorPaletteChange,
    codeBlockStyle,
    onCodeBlockStyleChange,
    tableStyle,
    onTableStyleChange,
    headingStyle,
    onHeadingStyleChange,
    pageBreakOnH1,
    onPageBreakOnH1Change,
    backgroundTheme,
    onBackgroundThemeChange,
  };

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose a style</h2>

      <button
        type="button"
        className="style-sheet-trigger secondary"
        onClick={() => setSheetOpen(true)}
      >
        Customize style
      </button>

      <DocumentPreview
        html={html}
        outputType={outputType}
        stylePreset={stylePreset}
        fontPreset={fontPreset}
        colorPalette={colorPalette}
        codeBlockStyle={codeBlockStyle}
        tableStyle={tableStyle}
        headingStyle={headingStyle}
        pageBreakOnH1={pageBreakOnH1}
        backgroundTheme={backgroundTheme}
      />
      <button type="button" onClick={onContinue}>
        Continue
      </button>

      <StyleSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Customize style">
        <StyleOptionsPanel {...panelProps} />
      </StyleSheet>
    </section>
  );
}
