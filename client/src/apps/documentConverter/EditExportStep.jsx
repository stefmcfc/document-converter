import { useState } from 'react';
import DocumentPreview from './DocumentPreview';

const FORMAT_LABELS = { html: 'HTML', docx: 'Word', pdf: 'PDF' };
const STYLE_LABELS = { 'formal-report': 'Formal report', 'compact-outline': 'Compact outline' };

// Step 4 of 4: the one do-everything step (spec: claude/specs/app-flow-rework.md §3) — edit
// the document and export it, using the format/style chosen in steps 2-3. AI enhancement was
// removed (claude/specs/remove-document-converter-ai-enhancement.md) — manual editing via the
// textarea below is the only way to change content now.
export default function EditExportStep({
  markdown,
  html,
  onMarkdownChange,
  onBlurRerender,
  format,
  stylePreset,
  fontPreset,
  colorPalette,
  headingStyle,
  pageBreakOnH1,
  onExport,
  onBackToFormat,
}) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const blob = await onExport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `document.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBackToFormat}>
        ← Change format/style
      </button>
      <h2>Edit &amp; Export</h2>
      <p className="format-style-summary">
        Exporting as <strong>{FORMAT_LABELS[format]}</strong> ·{' '}
        <strong>{STYLE_LABELS[stylePreset]}</strong>
      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <DocumentPreview
        html={html}
        format={format}
        stylePreset={stylePreset}
        fontPreset={fontPreset}
        colorPalette={colorPalette}
        headingStyle={headingStyle}
        pageBreakOnH1={pageBreakOnH1}
      />
      <label>
        Document content
        <textarea
          value={markdown}
          onChange={(event) => onMarkdownChange(event.target.value)}
          onBlur={onBlurRerender}
          rows={10}
        />
      </label>

      <button type="button" onClick={handleExport} disabled={exporting}>
        {exporting ? 'Exporting…' : `Download ${FORMAT_LABELS[format]}`}
      </button>
    </section>
  );
}
