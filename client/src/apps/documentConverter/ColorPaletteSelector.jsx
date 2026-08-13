// Must match server/apps/documentConverter/exportService.js's registered document-palette
// preset ids/hex values, which reproduce claude/specs/accent-palette-switcher.md §2's
// originally-authored table — deliberately not client/src/shared/palettes.js (that table's
// `default.accentSoft` was later overwritten for the app-chrome switcher's own unrelated job;
// see that spec's "Follow-up" section). Introduced PDF/.docx-only, HTML gained the same option
// at parity (claude/specs/html-dark-mode-theme.md §2) — applies to every format now. Not wired
// to the app-chrome palette switcher regardless of format — an independent choice, per
// claude/specs/document-style-options-pdf-docx.md §1. The server registry also carries dark-
// surface tokens (accentDark/accentSoftDark/softText/softTextDark) this component doesn't
// surface as swatches — they only drive the HTML preview's backgroundTheme: "dark" CSS.
export const COLOR_PALETTES = [
  { value: 'default', label: 'Default', accent: '#2563EB' },
  { value: 'teal', label: 'Teal', accent: '#0F7A82' },
  { value: 'blue', label: 'Blue', accent: '#2653EB' },
  { value: 'purple', label: 'Purple', accent: '#8B2FD1' },
  { value: 'pink', label: 'Pink', accent: '#D6266E' },
  { value: 'red', label: 'Red', accent: '#DC2626' },
  { value: 'orange', label: 'Orange', accent: '#BE490A' },
  { value: 'amber', label: 'Amber', accent: '#966C09' },
  { value: 'green', label: 'Green', accent: '#177D42' },
  { value: 'grey', label: 'Grey', accent: '#4B5563' },
];

export default function ColorPaletteSelector({ colorPalette, onChange, disabled = false }) {
  return (
    <div className="color-palette-selector" role="radiogroup" aria-label="Document color palette">
      {COLOR_PALETTES.map((palette) => (
        <button
          key={palette.value}
          type="button"
          role="radio"
          aria-checked={colorPalette === palette.value}
          onClick={() => onChange(palette.value)}
          disabled={disabled}
        >
          <span
            className="color-palette-swatch"
            style={{ background: palette.accent }}
            aria-hidden="true"
          />
          {palette.label}
        </button>
      ))}
    </div>
  );
}
