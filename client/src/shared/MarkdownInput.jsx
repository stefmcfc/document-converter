import { useState } from 'react';

// Shared by both apps: paste-or-upload Markdown, then hand it off via onContinue. Upload
// behavior is injected (onUploadFile) rather than imported, so this component has no
// dependency on either app's api.js. initialMarkdown seeds the textarea when the app already
// has content — e.g. navigating back to this step from later in the flow — so a route
// remount doesn't silently discard what the user already entered.
export default function MarkdownInput({
  onContinue,
  onUploadFile,
  title = 'Start with Markdown',
  initialMarkdown = '',
}) {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [error, setError] = useState(null);
  // Shared by upload and Continue (claude/specs/stages/15-edit-step-ux-polish.md) — both apps'
  // onContinue awaits an API call (render/parse) before navigating, which previously gave no
  // feedback while it ran; a disabled + relabeled ("Processing…") Continue button matches the
  // "Exporting…" pattern already used on the export buttons rather than adding a spinner.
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

  async function handleContinue() {
    if (markdown.trim() === '') {
      setError('Paste some Markdown or upload a file first.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onContinue(markdown);
    } finally {
      setBusy(false);
    }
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
        {busy ? 'Processing…' : 'Continue'}
      </button>
    </section>
  );
}
