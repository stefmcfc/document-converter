import { useEffect, useState } from 'react';
import MarkdownInput from '../../shared/MarkdownInput';
import EnhanceControls from '../../shared/EnhanceControls';
import DocumentPreview from './DocumentPreview';
import ExportStep from './ExportStep';
import { uploadFile, renderMarkdown, enhanceDocument, exportDocument } from './api';

// No "notes" mode — there's no presenter to write notes for.
const MODES = [
  { value: 'improve', label: 'Improve wording' },
  { value: 'expand', label: 'Expand sections' },
];

// Same step flow as SlideDeckApp minus theme/presenter state: the document has no
// live-themed preview, so the style preset lives on the export step instead.
export default function DocumentConverterApp() {
  const [step, setStep] = useState('input');
  const [markdown, setMarkdown] = useState('');
  const [html, setHtml] = useState('');
  // Snapshot from before the first enhancement — one document, so revert is all-or-nothing
  // rather than slide-deck's per-slide map.
  const [original, setOriginal] = useState(null);
  const [enhancementAvailable, setEnhancementAvailable] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((json) => setEnhancementAvailable(Boolean(json.enhancementAvailable)))
      .catch(() => setEnhancementAvailable(false));
  }, []);

  async function handleInputContinue(nextMarkdown) {
    setError(null);
    try {
      setHtml(await renderMarkdown(nextMarkdown));
      setMarkdown(nextMarkdown);
      setStep('preview');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEditBlur() {
    try {
      setHtml(await renderMarkdown(markdown));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEnhance(mode) {
    setBusy(mode);
    setError(null);
    try {
      const snapshot = original || { markdown, html };
      const enhanced = await enhanceDocument(markdown, mode);
      const enhancedHtml = await renderMarkdown(enhanced);
      setMarkdown(enhanced);
      setHtml(enhancedHtml);
      setOriginal(snapshot);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  function revertAll() {
    if (!original) return;
    setMarkdown(original.markdown);
    setHtml(original.html);
    setOriginal(null);
  }

  if (step === 'input') {
    return (
      <>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <MarkdownInput
          title="Document Converter"
          onUploadFile={uploadFile}
          onContinue={handleInputContinue}
        />
      </>
    );
  }

  if (step === 'preview') {
    return (
      <section className="panel">
        <h2>Preview</h2>
        <DocumentPreview html={html} />
        <label>
          Document content
          <textarea
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            onBlur={handleEditBlur}
            rows={10}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="button" onClick={() => setStep('enhance')}>
          Continue
        </button>
      </section>
    );
  }

  if (step === 'enhance') {
    return (
      <section className="panel">
        <h2>Enhance</h2>
        {!enhancementAvailable && <p>AI enhancement is unavailable — no provider is configured.</p>}
        {enhancementAvailable && (
          <EnhanceControls
            modes={MODES}
            onEnhance={handleEnhance}
            onRevertAll={revertAll}
            revertibleCount={original ? 1 : 0}
            busy={busy}
          />
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <DocumentPreview html={html} />
        <button type="button" onClick={() => setStep('export')}>
          Continue
        </button>
      </section>
    );
  }

  return <ExportStep markdown={markdown} onExport={exportDocument} />;
}
