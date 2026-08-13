// Must match server/apps/documentConverter/exportService.js's CODE_BLOCK_STYLES enum.
// Introduced PDF/.docx-only (claude/specs/stages/13-code-table-neutral-styles.md); HTML gained
// the same option at parity (claude/specs/html-dark-mode-theme.md §2) — applies to every format
// now.
export const CODE_BLOCK_STYLES = [
  { value: 'palette', label: 'Palette', desc: "The palette's light color, today's default" },
  { value: 'grey', label: 'Grey', desc: 'A fixed light grey, regardless of palette' },
];

export default function CodeBlockStyleSelector({ codeBlockStyle, onChange, disabled = false }) {
  return (
    <div className="code-block-style-selector" role="radiogroup" aria-label="Code block style">
      {CODE_BLOCK_STYLES.map((style) => (
        <button
          key={style.value}
          type="button"
          role="radio"
          aria-checked={codeBlockStyle === style.value}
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
