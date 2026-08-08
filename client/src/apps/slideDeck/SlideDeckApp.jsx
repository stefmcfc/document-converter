import { useEffect, useState } from 'react';
import MarkdownInput from '../../shared/MarkdownInput';
import PreviewStep from './PreviewStep';
import EnhanceStep from './EnhanceStep';
import ExportStep from './ExportStep';
import PresenterMode from './PresenterMode';
import { uploadFile, parseMarkdown, renderMarkdown, enhanceSlides, exportDeck } from './api';

export default function SlideDeckApp() {
  const [step, setStep] = useState('input');
  const [slides, setSlides] = useState([]);
  const [theme, setTheme] = useState('light');
  const [presentFromId, setPresentFromId] = useState(null);
  const [enhancementAvailable, setEnhancementAvailable] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((json) => setEnhancementAvailable(Boolean(json.enhancementAvailable)))
      .catch(() => setEnhancementAvailable(false));
  }, []);

  async function handleInputContinue(markdown) {
    setError(null);
    try {
      setSlides(await parseMarkdown(markdown));
      setStep('preview');
    } catch (err) {
      setError(err.message);
    }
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

  if (step === 'input') {
    return (
      <>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <MarkdownInput
          title="Slide Deck Generator"
          onUploadFile={uploadFile}
          onContinue={handleInputContinue}
        />
      </>
    );
  }

  if (step === 'preview') {
    return (
      <PreviewStep
        slides={slides}
        onSlidesChange={setSlides}
        theme={theme}
        onThemeChange={setTheme}
        onRenderMarkdown={renderMarkdown}
        onContinue={() => setStep('enhance')}
        onPresent={setPresentFromId}
      />
    );
  }

  if (step === 'enhance') {
    return (
      <EnhanceStep
        slides={slides}
        onSlidesChange={setSlides}
        onEnhance={enhanceSlides}
        onContinue={() => setStep('export')}
        enhancementAvailable={enhancementAvailable}
      />
    );
  }

  return <ExportStep slides={slides} theme={theme} onExport={exportDeck} />;
}
