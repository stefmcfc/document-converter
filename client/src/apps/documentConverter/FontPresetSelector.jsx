// Must match server/apps/documentConverter/exportService.js's registered document-font preset
// ids/fontFamily values. Introduced PDF/.docx-only (claude/specs/document-style-options-pdf-docx.md
// §2.1), HTML gained the same option at parity (claude/specs/html-dark-mode-theme.md §2) —
// applies to every format now. One font for the whole document, headings and body alike; code
// blocks always use the fixed monospace font regardless of this choice. `fontFamily` drives both
// the button's own preview text (claude/specs/style-step-sheet-layout.md §4) and must stay in
// sync with the server's registration, same duplication pattern as
// StylePresetSelector/ColorPaletteSelector.
export const FONT_PRESETS = [
  {
    value: 'system-sans',
    label: 'System Sans',
    desc: "The OS's default sans-serif",
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
  {
    value: 'classic-serif',
    label: 'Classic Serif',
    desc: 'Georgia — traditional, readable',
    fontFamily: 'Georgia, "Times New Roman", serif',
  },
  {
    value: 'modern-serif',
    label: 'Modern Serif',
    desc: 'Palatino — elegant, book-like',
    fontFamily: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
  },
  {
    value: 'humanist-sans',
    label: 'Humanist Sans',
    desc: 'Calibri — warm, contemporary',
    fontFamily: 'Calibri, Candara, "Segoe UI", Optima, sans-serif',
  },
  {
    value: 'monospace',
    label: 'Monospace',
    desc: 'Consolas — fixed-width, technical',
    fontFamily: '"Consolas", "Courier New", monospace',
  },
  {
    value: 'literary-serif',
    label: 'Literary Serif',
    desc: 'Garamond — elegant, literary',
    fontFamily: 'Garamond, "Book Antiqua", serif',
  },
  {
    value: 'rounded-sans',
    label: 'Rounded Sans',
    desc: 'Verdana — clear at small sizes',
    fontFamily: 'Verdana, Geneva, sans-serif',
  },
  {
    value: 'compact-sans',
    label: 'Compact Sans',
    desc: 'Trebuchet — compact, technical',
    fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
  },
];

export default function FontPresetSelector({ fontPreset, onChange, disabled = false }) {
  return (
    <div className="font-preset-selector" role="radiogroup" aria-label="Document font">
      {FONT_PRESETS.map((preset) => (
        <button
          key={preset.value}
          type="button"
          role="radio"
          aria-checked={fontPreset === preset.value}
          onClick={() => onChange(preset.value)}
          disabled={disabled}
        >
          <strong style={{ fontFamily: preset.fontFamily }}>{preset.label}</strong>
          <span>{preset.desc}</span>
        </button>
      ))}
    </div>
  );
}
