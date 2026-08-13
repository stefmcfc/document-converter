import StylePresetSelector from './StylePresetSelector';
import FontPresetSelector from './FontPresetSelector';
import ColorPaletteSelector from './ColorPaletteSelector';
import CodeBlockStyleSelector from './CodeBlockStyleSelector';
import TableStyleSelector from './TableStyleSelector';
import HeadingStyleSelector from './HeadingStyleSelector';

// The style step's actual controls, headed sections (claude/specs/style-step-sheet-layout.md
// §3) — rendered inside StyleSheet.jsx's drawer. Kept as its own component (rather than folded
// into StyleStep.jsx directly) mostly as a legacy of when it had two render sites, one inline
// and one in the sheet (claude/specs/stages/16-remove-classic-style-layout.md removed the
// inline one) — still a reasonable split on its own merits, so left as-is.
//
// Code Block/Table Style (claude/specs/stages/13-code-table-neutral-styles.md) sit right after
// Palette — both are palette-consuming toggles, same as Header Styling, so the three stay
// grouped together ahead of Page Breaks.
//
// Each section is a native <details>, not a plain <section>
// (claude/specs/style-panel-expansion.md §1) — free keyboard/ARIA collapse behavior with no
// new state. Only Document Style starts open (it's the one section shown regardless of
// showPrintOptions); the rest start closed so the panel doesn't open on a wall of controls.
//
// Each summary is tinted with the app chrome's own accent (--ui-accent-soft, set globally by
// PaletteSwitcher.jsx) — the top-right "Accent" switcher, not the document's own colorPalette
// below (§5). Plain CSS, no prop/attribute needed here.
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
      <details className="style-options-section" open>
        <summary>
          <h3>Document Style</h3>
        </summary>
        <StylePresetSelector stylePreset={stylePreset} onChange={onStylePresetChange} />
      </details>
      {showPrintOptions && (
        <>
          <details className="style-options-section">
            <summary>
              <h3>Font</h3>
            </summary>
            <FontPresetSelector fontPreset={fontPreset} onChange={onFontPresetChange} />
          </details>
          <details className="style-options-section">
            <summary>
              <h3>Palette</h3>
            </summary>
            <ColorPaletteSelector colorPalette={colorPalette} onChange={onColorPaletteChange} />
          </details>
          <details className="style-options-section">
            <summary>
              <h3>Code Block</h3>
            </summary>
            <CodeBlockStyleSelector
              codeBlockStyle={codeBlockStyle}
              onChange={onCodeBlockStyleChange}
            />
          </details>
          <details className="style-options-section">
            <summary>
              <h3>Table Style</h3>
            </summary>
            <TableStyleSelector tableStyle={tableStyle} onChange={onTableStyleChange} />
          </details>
          <details className="style-options-section">
            <summary>
              <h3>Header Styling</h3>
            </summary>
            <HeadingStyleSelector headingStyle={headingStyle} onChange={onHeadingStyleChange} />
          </details>
          <details className="style-options-section">
            <summary>
              <h3>Page Breaks</h3>
            </summary>
            <label className="page-break-toggle">
              <input
                type="checkbox"
                checked={pageBreakOnH1}
                onChange={(event) => onPageBreakOnH1Change(event.target.checked)}
              />
              Start a new page at each top-level heading
            </label>
          </details>
        </>
      )}
    </div>
  );
}
