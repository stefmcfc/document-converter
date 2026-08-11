// Must match server/apps/documentConverter/exportService.js's registered document-font preset
// ids. PDF/.docx only (claude/specs/document-style-options-pdf-docx.md §2.1) — one font for the
// whole document, headings and body alike; code blocks always use the fixed monospace font
// regardless of this choice.
export const FONT_PRESETS = [
  { value: 'system-sans', label: 'System Sans', desc: "The OS's default sans-serif" },
  { value: 'classic-serif', label: 'Classic Serif', desc: 'Georgia — traditional, readable' },
  { value: 'modern-serif', label: 'Modern Serif', desc: 'Palatino — elegant, book-like' },
  { value: 'humanist-sans', label: 'Humanist Sans', desc: 'Calibri — warm, contemporary' },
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
          <strong>{preset.label}</strong>
          <span>{preset.desc}</span>
        </button>
      ))}
    </div>
  );
}
