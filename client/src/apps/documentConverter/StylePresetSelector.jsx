// Must match server/apps/documentConverter/exportService.js's registered document-style
// preset ids. Descriptions deliberately don't mention font — for format: "docx"/"pdf" this
// preset no longer controls it (that's FontPresetSelector's job,
// claude/specs/document-style-options-pdf-docx.md §2.3); claude/specs/style-step-sheet-layout.md
// §4 accepts this is technically still true for format: "html" (untouched, Part 2) as a
// deliberate simplification.
export const STYLE_PRESETS = [
  {
    value: 'formal-report',
    label: 'Formal report',
    desc: 'Roomy line spacing, 1-inch margins',
  },
  {
    value: 'compact-outline',
    label: 'Compact outline',
    desc: 'Tight spacing, half-inch margins',
  },
  {
    value: 'manuscript',
    label: 'Manuscript',
    desc: 'Double line spacing, 1.25-inch margins',
  },
  {
    value: 'technical-manual',
    label: 'Technical manual',
    desc: 'Even spacing, 0.75-inch margins',
  },
];

export default function StylePresetSelector({ stylePreset, onChange, disabled = false }) {
  return (
    <div className="style-preset-selector" role="radiogroup" aria-label="Document style">
      {STYLE_PRESETS.map((preset) => (
        <button
          key={preset.value}
          type="button"
          role="radio"
          aria-checked={stylePreset === preset.value}
          onClick={() => onChange(preset.value)}
          disabled={disabled}
        >
          <strong>{preset.label}</strong>
          <span>{preset.desc}</span>
        </button>
      ))}
    </div>
  );
}
