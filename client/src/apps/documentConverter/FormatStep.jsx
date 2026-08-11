// Step 2 of 4: format only. Style/preview and editing are separate steps (spec:
// claude/specs/app-flow-rework.md) so the user commits to a format before seeing a styled
// preview, rather than choosing everything at the very end.
const FORMATS = [
  { value: 'pdf', label: 'PDF', desc: 'Continuous multi-page document — best for sharing' },
  { value: 'docx', label: 'Word', desc: 'Editable .docx, opens in Word or LibreOffice' },
  { value: 'html', label: 'HTML', desc: 'Single self-contained file, opens in any browser' },
];

export default function FormatStep({ format, onFormatChange, onBack, onContinue }) {
  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose a format</h2>
      <div className="mode-selector" role="radiogroup" aria-label="Export format">
        {FORMATS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={format === f.value}
            onClick={() => onFormatChange(f.value)}
          >
            <strong>{f.label}</strong>
            <span>{f.desc}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
