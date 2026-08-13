// Must match server/apps/documentConverter/exportService.js's HEADING_STYLES enum.
// Introduced PDF/.docx-only (claude/specs/document-style-options-pdf-docx.md §2.4; shaded-lined
// added by claude/specs/style-step-sheet-layout.md §5); HTML gained the same option at parity
// (claude/specs/html-dark-mode-theme.md §2) — applies to every format now.
export const HEADING_STYLES = [
  { value: 'plain', label: 'Plain', desc: "No color — today's default heading look" },
  { value: 'coloured', label: 'Coloured', desc: 'Heading text in the palette color' },
  { value: 'shaded', label: 'Shaded', desc: 'A full-width tinted band behind the heading' },
  { value: 'lined', label: 'Lined', desc: 'A colored rule under the heading, full width' },
  {
    value: 'shaded-lined',
    label: 'Shaded + Lined',
    desc: 'Both the tinted band and the rule, together',
  },
];

export default function HeadingStyleSelector({ headingStyle, onChange, disabled = false }) {
  return (
    <div className="heading-style-selector" role="radiogroup" aria-label="Heading style">
      {HEADING_STYLES.map((style) => (
        <button
          key={style.value}
          type="button"
          role="radio"
          aria-checked={headingStyle === style.value}
          onClick={() => onChange(style.value)}
          disabled={disabled}
        >
          <strong>{style.label}</strong>
          <span>{style.desc}</span>
        </button>
      ))}
    </div>
  );
}
