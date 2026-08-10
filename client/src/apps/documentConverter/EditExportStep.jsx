import { useState } from 'react';
import EnhanceControls from '../../shared/EnhanceControls';
import DocumentPreview from './DocumentPreview';

// No "notes" mode — there's no presenter to write notes for.
const MODES = [
  { value: 'improve', label: 'Improve wording' },
  { value: 'expand', label: 'Expand sections' },
];

const FORMAT_LABELS = { html: 'HTML', docx: 'Word', pdf: 'PDF' };
const STYLE_LABELS = { 'formal-report': 'Formal report', 'compact-outline': 'Compact outline' };

// Step 4 of 4: the one do-everything step (spec: claude/specs/app-flow-rework.md §3) — edit
// the document, enhance it with AI, and export it, all using the format/style chosen in
// steps 2-3. Enhance/revert semantics are unchanged from the old dedicated Enhance step;
// export just no longer offers its own format/style pickers, since those already happened.
export default function EditExportStep({
  markdown,
  html,
  onMarkdownChange,
  onBlurRerender,
  onEnhance,
  onRevert,
  format,
  stylePreset,
  onExport,
  enhancementAvailable,
  onBackToFormat,
}) {
  const [original, setOriginal] = useState(null);
  const [enhanceBusy, setEnhanceBusy] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  async function handleEnhance(mode) {
    setEnhanceBusy(mode);
    setError(null);
    try {
      const snapshot = original || { markdown, html };
      await onEnhance(mode);
      setOriginal(snapshot);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnhanceBusy(null);
    }
  }

  function revertAll() {
    if (!original) return;
    onRevert(original);
    setOriginal(null);
  }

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

      {!enhancementAvailable && <p>AI enhancement is unavailable — no provider is configured.</p>}
      {enhancementAvailable && (
        <EnhanceControls
          modes={MODES}
          onEnhance={handleEnhance}
          onRevertAll={revertAll}
          revertibleCount={original ? 1 : 0}
          busy={enhanceBusy}
        />
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <DocumentPreview html={html} stylePreset={stylePreset} />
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
