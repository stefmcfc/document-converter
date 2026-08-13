// Must match server/apps/documentConverter/exportService.js's TABLE_STYLES enum.
// Introduced PDF-only — .docx tables already degrade to plain text, unaffected either way
// (claude/specs/stages/13-code-table-neutral-styles.md). HTML gained the same option at parity
// (claude/specs/html-dark-mode-theme.md §2) — applies to HTML/PDF now, still not .docx.
export const TABLE_STYLES = [
  { value: 'palette', label: 'Palette', desc: "The palette's colors, today's default" },
  { value: 'black', label: 'Black', desc: 'Fixed black border/text/header, regardless of palette' },
  // claude/specs/style-panel-expansion.md §2 — border/text stay black like "Black", but the
  // header background keeps the palette tint like "Palette".
  {
    value: 'palette-header',
    label: 'Palette header',
    desc: 'Palette color on the header background only; border and text stay black',
  },
];

export default function TableStyleSelector({ tableStyle, onChange, disabled = false }) {
  return (
    <div className="table-style-selector" role="radiogroup" aria-label="Table style">
      {TABLE_STYLES.map((style) => (
        <button
          key={style.value}
          type="button"
          role="radio"
          aria-checked={tableStyle === style.value}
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
