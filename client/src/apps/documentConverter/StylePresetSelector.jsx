// Must match server/apps/documentConverter/exportService.js's registered document-style
// preset ids.
export const STYLE_PRESETS = [
  {
    value: 'formal-report',
    label: 'Formal report',
    desc: 'Serif type, roomy line spacing, 1-inch margins',
  },
  {
    value: 'compact-outline',
    label: 'Compact outline',
    desc: 'Sans-serif type, tight spacing, half-inch margins',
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
