import StylePresetSelector from './StylePresetSelector';
import FontPresetSelector from './FontPresetSelector';
import ColorPaletteSelector from './ColorPaletteSelector';
import CodeBlockStyleSelector from './CodeBlockStyleSelector';
import TableStyleSelector from './TableStyleSelector';
import HeadingStyleSelector from './HeadingStyleSelector';

// The style step's actual controls, headed sections (claude/specs/style-step-sheet-layout.md
// §3) — the single source of truth for section content, rendered inline by the classic layout
// and inside StyleSheet.jsx by the sheet layout, so the two layouts can never drift apart on
// *what* they offer, only how it's presented (EARS 11).
//
// Code Block/Table Style (claude/specs/stages/13-code-table-neutral-styles.md) sit right after
// Palette — both are palette-consuming toggles, same as Header Styling, so the three stay
// grouped together ahead of Page Breaks.
export default function StyleOptionsPanel({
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
}) {
  return (
    <div className="style-options-panel">
      <section className="style-options-section">
        <h3>Document Style</h3>
        <StylePresetSelector stylePreset={stylePreset} onChange={onStylePresetChange} />
      </section>
      {showPrintOptions && (
        <>
          <section className="style-options-section">
            <h3>Font</h3>
            <FontPresetSelector fontPreset={fontPreset} onChange={onFontPresetChange} />
          </section>
          <section className="style-options-section">
            <h3>Palette</h3>
            <ColorPaletteSelector colorPalette={colorPalette} onChange={onColorPaletteChange} />
          </section>
          <section className="style-options-section">
            <h3>Code Block</h3>
            <CodeBlockStyleSelector
              codeBlockStyle={codeBlockStyle}
              onChange={onCodeBlockStyleChange}
            />
          </section>
          <section className="style-options-section">
            <h3>Table Style</h3>
            <TableStyleSelector tableStyle={tableStyle} onChange={onTableStyleChange} />
          </section>
          <section className="style-options-section">
            <h3>Header Styling</h3>
            <HeadingStyleSelector headingStyle={headingStyle} onChange={onHeadingStyleChange} />
          </section>
          <section className="style-options-section">
            <h3>Page Breaks</h3>
            <label className="page-break-toggle">
              <input
                type="checkbox"
                checked={pageBreakOnH1}
                onChange={(event) => onPageBreakOnH1Change(event.target.checked)}
              />
              Start a new page at each top-level heading
            </label>
          </section>
        </>
      )}
    </div>
  );
}
