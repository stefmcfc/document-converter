// Step 2 of 4: output type only. Style/preview and editing are separate steps (spec:
// claude/specs/app-flow-rework.md).
//
// Two choices, not three (claude/specs/document-converter-merge-docx-pdf-flow.md) — Word and
// PDF share every style control already (document-style-options-pdf-docx.md), so which
// concrete format to download is decided at the download click in step 4, not here.
const OUTPUT_TYPES = [
  {
    value: 'document',
    label: 'Document',
    desc: 'Word or PDF — choose the exact file when you download',
  },
  { value: 'html', label: 'HTML', desc: 'Single self-contained file, opens in any browser' },
];

export default function OutputStep({ outputType, onOutputTypeChange, onBack, onContinue }) {
  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose an output</h2>
      <div className="mode-selector" role="radiogroup" aria-label="Document output">
        {OUTPUT_TYPES.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={outputType === option.value}
            onClick={() => onOutputTypeChange(option.value)}
          >
            <strong>{option.label}</strong>
            <span>{option.desc}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
