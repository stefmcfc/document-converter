import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import MarkdownInput from '../../shared/MarkdownInput';
import FormatStep from './FormatStep';
import StyleStep from './StyleStep';
import EditExportStep from './EditExportStep';
import PresenterMode from './PresenterMode';
import { uploadFile, parseMarkdown, renderMarkdown, enhanceSlides, exportDeck } from './api';

const BASE = '/slide-deck';

// Route-based step flow (spec: claude/specs/app-flow-rework.md): input -> format ->
// style+preview (read-only) -> edit+export. Content state is lifted here so it survives
// navigating between the nested routes below — only the guard redirect or starting over from
// input actually clears it. Presenter Mode is a fullscreen overlay, not a route: it's
// transient/fullscreen, not a page a user would want browser history to land back on.
export default function SlideDeckApp() {
  const navigate = useNavigate();
  const [markdown, setMarkdown] = useState('');
  const [slides, setSlides] = useState([]);
  const [theme, setTheme] = useState('light');
  const [format, setFormat] = useState('pdf');
  const [includeNotesPref, setIncludeNotesPref] = useState(false);
  const [presentFromId, setPresentFromId] = useState(null);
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
      setSlides(await parseMarkdown(nextMarkdown));
      setMarkdown(nextMarkdown);
      navigate(`${BASE}/format`);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleExport(actualIncludeNotes) {
    return exportDeck(slides, format, theme, actualIncludeNotes);
  }

  if (presentFromId !== null) {
    return (
      <PresenterMode
        slides={slides}
        startId={presentFromId}
        onExit={() => setPresentFromId(null)}
      />
    );
  }

  // Mid-flow routes need slides to render meaningfully; a hard reload or a bookmarked/typed
  // URL has none, so redirect to input rather than showing a broken page.
  const hasContent = slides.length > 0;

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
              title="Slide Deck Generator"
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
                includeNotesPref={includeNotesPref}
                onIncludeNotesPrefChange={setIncludeNotesPref}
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
                slides={slides}
                theme={theme}
                onThemeChange={setTheme}
                onPresent={setPresentFromId}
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
                slides={slides}
                onSlidesChange={setSlides}
                theme={theme}
                onRenderMarkdown={renderMarkdown}
                format={format}
                includeNotesPref={includeNotesPref}
                onEnhance={enhanceSlides}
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
