import { useState } from 'react';

// Shared by both apps: paste-or-upload Markdown, then hand it off via onContinue. Upload
// behavior is injected (onUploadFile) rather than imported, so this component has no
// dependency on either app's api.js.
export default function MarkdownInput({ onContinue, onUploadFile, title = 'Start with Markdown' }) {
  const [markdown, setMarkdown] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await onUploadFile(file);
      setMarkdown(text);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleContinue() {
    if (markdown.trim() === '') {
      setError('Paste some Markdown or upload a file first.');
      return;
    }
    setError(null);
    onContinue(markdown);
  }

  return (
    <section className="panel">
      <h2>{title}</h2>
      <textarea
        value={markdown}
        onChange={(event) => setMarkdown(event.target.value)}
        rows={16}
        placeholder="# My Deck&#10;&#10;Paste Markdown here..."
      />
      <label>
        Upload a .md file
        <input type="file" accept=".md" onChange={handleFile} disabled={busy} />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="button" onClick={handleContinue} disabled={busy}>
        Continue
      </button>
    </section>
  );
}
