import StylePresetSelector from './StylePresetSelector';
import DocumentPreview from './DocumentPreview';

// Step 3 of 4: style + read-only preview. No editable textarea here — editing is step 4's
// job (spec: claude/specs/app-flow-rework.md §3), so a change made here can't be silently
// discarded by navigating on to pick a style.
export default function StyleStep({ stylePreset, onStylePresetChange, html, onBack, onContinue }) {
  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBack}>
        ← Back
      </button>
      <h2>Choose a style</h2>
      <StylePresetSelector stylePreset={stylePreset} onChange={onStylePresetChange} />
      <DocumentPreview html={html} stylePreset={stylePreset} />
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </section>
  );
}
