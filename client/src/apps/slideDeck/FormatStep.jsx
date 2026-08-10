// Step 2 of 4: format, plus a forward-looking "include speaker notes" preference. Notes
// don't exist yet at this point (enhance now happens in the final edit step), so this
// checkbox can't be gated on whether any slide currently has notes the way the old export
// step's did — it's just intent, resolved against real notes at export time (EditExportStep).
const FORMATS = [
  { value: 'pdf', label: 'PDF', desc: 'One slide per page — best for sharing' },
  { value: 'html', label: 'HTML', desc: 'Single self-contained file, opens in any browser' },
];

export default function FormatStep({
  format,
  onFormatChange,
  includeNotesPref,
  onIncludeNotesPrefChange,
  onBack,
  onContinue,
}) {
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
      <label className="notes-checkbox">
        <input
          type="checkbox"
          checked={includeNotesPref}
          onChange={(event) => onIncludeNotesPrefChange(event.target.checked)}
        />
        Include speaker notes, if generated later
      </label>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
