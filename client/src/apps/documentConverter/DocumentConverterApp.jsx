import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import MarkdownInput from '../../shared/MarkdownInput';
import FormatStep from './FormatStep';
import StyleStep from './StyleStep';
import EditExportStep from './EditExportStep';
import { uploadFile, renderMarkdown, enhanceDocument, exportDocument } from './api';

const BASE = '/document-converter';

// Route-based step flow (spec: claude/specs/app-flow-rework.md): input -> format ->
// style+preview (read-only) -> edit+export. Content state is lifted here so it survives
// navigating between the nested routes below — only the guard redirect or starting over from
// input actually clears it.
export default function DocumentConverterApp() {
  const navigate = useNavigate();
  const [markdown, setMarkdown] = useState('');
  const [html, setHtml] = useState('');
  const [format, setFormat] = useState('pdf');
  const [stylePreset, setStylePreset] = useState('formal-report');
  const [enhancementAvailable, setEnhancementAvailable] = useState(false);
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
      navigate(`${BASE}/format`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBlurRerender() {
    try {
      setHtml(await renderMarkdown(markdown));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEnhance(mode) {
    const enhanced = await enhanceDocument(markdown, mode);
    const enhancedHtml = await renderMarkdown(enhanced);
    setMarkdown(enhanced);
    setHtml(enhancedHtml);
  }

  function handleRevert(snapshot) {
    setMarkdown(snapshot.markdown);
    setHtml(snapshot.html);
  }

  function handleExport() {
    return exportDocument(markdown, format, stylePreset);
  }

  // Mid-flow routes need content to render meaningfully; a hard reload or a bookmarked/typed
  // URL has none, so redirect to input rather than showing a broken page.
  const hasContent = markdown !== '';

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <Routes>
        <Route
          index
          element={
            <MarkdownInput
              title="Document Converter"
              initialMarkdown={markdown}
              onUploadFile={uploadFile}
              onContinue={handleInputContinue}
            />
          }
        />
        <Route
          path="format"
          element={
            hasContent ? (
              <FormatStep
                format={format}
                onFormatChange={setFormat}
                onBack={() => navigate(BASE)}
                onContinue={() => navigate(`${BASE}/style`)}
              />
            ) : (
              <Navigate to={BASE} replace />
            )
          }
        />
        <Route
          path="style"
          element={
            hasContent ? (
              <StyleStep
                stylePreset={stylePreset}
                onStylePresetChange={setStylePreset}
                html={html}
                onBack={() => navigate(`${BASE}/format`)}
                onContinue={() => navigate(`${BASE}/edit`)}
              />
            ) : (
              <Navigate to={BASE} replace />
            )
          }
        />
        <Route
          path="edit"
          element={
            hasContent ? (
              <EditExportStep
                markdown={markdown}
                html={html}
                onMarkdownChange={setMarkdown}
                onBlurRerender={handleBlurRerender}
                onEnhance={handleEnhance}
                onRevert={handleRevert}
                format={format}
                stylePreset={stylePreset}
                onExport={handleExport}
                enhancementAvailable={enhancementAvailable}
                onBackToFormat={() => navigate(`${BASE}/format`)}
              />
            ) : (
              <Navigate to={BASE} replace />
            )
          }
        />
      </Routes>
    </>
  );
}
