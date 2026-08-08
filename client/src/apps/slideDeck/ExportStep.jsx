import { useState } from 'react';

const FORMATS = [
  { value: 'pdf', label: 'PDF', desc: 'One slide per page — best for sharing' },
  { value: 'html', label: 'HTML', desc: 'Single self-contained file, opens in any browser' },
];

export default function ExportStep({ slides, theme, onExport }) {
  const [format, setFormat] = useState('pdf');
  const [includeNotes, setIncludeNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const hasNotes = slides.some(
    (slide) => typeof slide.notes === 'string' && slide.notes.trim() !== ''
  );

  async function handleExport() {
    setBusy(true);
    setError(null);
    try {
      const blob = await onExport(slides, format, theme, includeNotes && hasNotes);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `slide-deck.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Export</h2>
      <div className="mode-selector" role="radiogroup" aria-label="Export format">
        {FORMATS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={format === f.value}
            onClick={() => setFormat(f.value)}
            disabled={busy}
          >
            <strong>{f.label}</strong>
            <span>{f.desc}</span>
          </button>
        ))}
      </div>
      <label className="notes-checkbox">
        <input
          type="checkbox"
          checked={includeNotes && hasNotes}
          disabled={busy || !hasNotes}
          onChange={(event) => setIncludeNotes(event.target.checked)}
        />
        Include speaker notes
        {!hasNotes && (
          <span className="notes-checkbox-hint">
            (no slides have notes — generate them on the Enhance step)
          </span>
        )}
      </label>
      <button type="button" onClick={handleExport} disabled={busy}>
        {busy ? 'Exporting…' : `Download ${format.toUpperCase()}`}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
