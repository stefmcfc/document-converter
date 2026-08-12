import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import MarkdownInput from '../../shared/MarkdownInput';
import FormatStep from './FormatStep';
import StyleStep from './StyleStep';
import EditExportStep from './EditExportStep';
import { uploadFile, renderMarkdown, exportDocument } from './api';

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
  // PDF/Word-only (claude/specs/document-style-options-pdf-docx.md) — defaults reproduce
  // today's plain, uncolored look with no forced page breaks (spec §9 EARS 17).
  const [fontPreset, setFontPreset] = useState('system-sans');
  const [colorPalette, setColorPalette] = useState('default');
  const [headingStyle, setHeadingStyle] = useState('plain');
  const [pageBreakOnH1, setPageBreakOnH1] = useState(false);
  const [error, setError] = useState(null);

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

  function handleExport() {
    return exportDocument(markdown, format, stylePreset, {
      fontPreset,
      colorPalette,
      headingStyle,
      pageBreakOnH1,
    });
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
                format={format}
                stylePreset={stylePreset}
                onStylePresetChange={setStylePreset}
                fontPreset={fontPreset}
                onFontPresetChange={setFontPreset}
                colorPalette={colorPalette}
                onColorPaletteChange={setColorPalette}
                headingStyle={headingStyle}
                onHeadingStyleChange={setHeadingStyle}
                pageBreakOnH1={pageBreakOnH1}
                onPageBreakOnH1Change={setPageBreakOnH1}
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
                format={format}
                stylePreset={stylePreset}
                fontPreset={fontPreset}
                colorPalette={colorPalette}
                headingStyle={headingStyle}
                pageBreakOnH1={pageBreakOnH1}
                onExport={handleExport}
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
