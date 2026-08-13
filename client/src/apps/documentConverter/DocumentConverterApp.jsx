import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import MarkdownInput from '../../shared/MarkdownInput';
import OutputStep from './OutputStep';
import StyleStep from './StyleStep';
import EditExportStep from './EditExportStep';
import { uploadFile, renderMarkdown, exportDocument } from './api';

const BASE = '/document-converter';

// Route-based step flow (spec: claude/specs/app-flow-rework.md): input -> output ->
// style+preview (read-only) -> edit+export. Content state is lifted here so it survives
// navigating between the nested routes below — only the guard redirect or starting over from
// input actually clears it.
//
// outputType ("document" | "html") replaces the old three-way format choice
// (claude/specs/document-converter-merge-docx-pdf-flow.md) — Word and PDF share every style
// control already (document-style-options-pdf-docx.md), so which concrete format to download
// is decided at the download click in step 4, not tracked in state at all. handleExport takes
// the concrete format as a parameter for exactly that reason.
export default function DocumentConverterApp() {
  const navigate = useNavigate();
  const [markdown, setMarkdown] = useState('');
  const [html, setHtml] = useState('');
  const [outputType, setOutputType] = useState('document');
  const [stylePreset, setStylePreset] = useState('formal-report');
  // PDF/Word-only (claude/specs/document-style-options-pdf-docx.md) — defaults reproduce
  // today's plain, uncolored look with no forced page breaks (spec §9 EARS 17).
  const [fontPreset, setFontPreset] = useState('system-sans');
  const [colorPalette, setColorPalette] = useState('default');
  // claude/specs/stages/13-code-table-neutral-styles.md — 'palette' defaults reproduce
  // today's look exactly.
  const [codeBlockStyle, setCodeBlockStyle] = useState('palette');
  const [tableStyle, setTableStyle] = useState('palette');
  const [headingStyle, setHeadingStyle] = useState('plain');
  const [pageBreakOnH1, setPageBreakOnH1] = useState(false);
  // HTML-only (claude/specs/html-dark-mode-theme.md §4) — PDF/.docx have no background concept.
  // 'light' reproduces today's white-page look, same "default must look like before this
  // feature existed" principle as the other style fields' defaults.
  const [backgroundTheme, setBackgroundTheme] = useState('light');
  const [error, setError] = useState(null);

  async function handleInputContinue(nextMarkdown) {
    setError(null);
    try {
      setHtml(await renderMarkdown(nextMarkdown));
      setMarkdown(nextMarkdown);
      navigate(`${BASE}/output`);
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

  function handleExport(concreteFormat) {
    return exportDocument(markdown, concreteFormat, stylePreset, {
      fontPreset,
      colorPalette,
      headingStyle,
      pageBreakOnH1,
      codeBlockStyle,
      tableStyle,
      backgroundTheme,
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
          path="output"
          element={
            hasContent ? (
              <OutputStep
                outputType={outputType}
                onOutputTypeChange={setOutputType}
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
                outputType={outputType}
                stylePreset={stylePreset}
                onStylePresetChange={setStylePreset}
                fontPreset={fontPreset}
                onFontPresetChange={setFontPreset}
                colorPalette={colorPalette}
                onColorPaletteChange={setColorPalette}
                codeBlockStyle={codeBlockStyle}
                onCodeBlockStyleChange={setCodeBlockStyle}
                tableStyle={tableStyle}
                onTableStyleChange={setTableStyle}
                headingStyle={headingStyle}
                onHeadingStyleChange={setHeadingStyle}
                pageBreakOnH1={pageBreakOnH1}
                onPageBreakOnH1Change={setPageBreakOnH1}
                backgroundTheme={backgroundTheme}
                onBackgroundThemeChange={setBackgroundTheme}
                html={html}
                onBack={() => navigate(`${BASE}/output`)}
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
                outputType={outputType}
                stylePreset={stylePreset}
                fontPreset={fontPreset}
                colorPalette={colorPalette}
                codeBlockStyle={codeBlockStyle}
                tableStyle={tableStyle}
                headingStyle={headingStyle}
                pageBreakOnH1={pageBreakOnH1}
                backgroundTheme={backgroundTheme}
                onExport={handleExport}
                onBackToOutput={() => navigate(`${BASE}/output`)}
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
