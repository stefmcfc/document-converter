import { useState } from 'react';
import StylePresetSelector from './StylePresetSelector';

const FORMATS = [
  { value: 'pdf', label: 'PDF', desc: 'Continuous multi-page document — best for sharing' },
  { value: 'docx', label: 'Word', desc: 'Editable .docx, opens in Word or LibreOffice' },
  { value: 'html', label: 'HTML', desc: 'Single self-contained file, opens in any browser' },
];

export default function ExportStep({ markdown, onExport }) {
  const [format, setFormat] = useState('pdf');
  const [stylePreset, setStylePreset] = useState('formal-report');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleExport() {
    setBusy(true);
    setError(null);
    try {
      const blob = await onExport(markdown, format, stylePreset);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `document.${format}`;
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
      <StylePresetSelector stylePreset={stylePreset} onChange={setStylePreset} disabled={busy} />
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
