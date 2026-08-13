import { useRef, useState } from 'react';
import DocumentPreview from './DocumentPreview';

// claude/specs/stages/15-edit-step-ux-polish.md — the drag handle between the preview and the
// textarea redistributes height between the two rather than growing/shrinking independently;
// neither pane can be dragged smaller than this.
const MIN_PANE_HEIGHT = 100;
const RESIZE_KEY_STEP = 20;

const STYLE_LABELS = {
  'formal-report': 'Formal report',
  'compact-outline': 'Compact outline',
  manuscript: 'Manuscript',
  'technical-manual': 'Technical manual',
};

// Word and PDF are decided here, at the download click, not earlier
// (claude/specs/document-converter-merge-docx-pdf-flow.md) — outputType "document" offers
// both buttons since every style control up to this point already applies identically to
// either. FORMAT_BUTTONS' order also drives download filenames/labels.
const FORMAT_BUTTONS = {
  document: [
    { format: 'pdf', label: 'PDF' },
    { format: 'docx', label: 'Word' },
  ],
  html: [{ format: 'html', label: 'HTML' }],
};

// Step 4 of 4: the one do-everything step (spec: claude/specs/app-flow-rework.md §3) — edit
// the document and export it, using the output type/style chosen in steps 2-3. AI enhancement
// was removed (claude/specs/remove-document-converter-ai-enhancement.md) — manual editing via
// the textarea below is the only way to change content now.
export default function EditExportStep({
  markdown,
  html,
  onMarkdownChange,
  onBlurRerender,
  outputType,
  stylePreset,
  fontPreset,
  colorPalette,
  codeBlockStyle,
  tableStyle,
  headingStyle,
  pageBreakOnH1,
  backgroundTheme,
  onExport,
  onBackToOutput,
}) {
  // null when idle, otherwise the concrete format currently downloading — every document-
  // format button disables while this is set, preventing overlapping export requests.
  const [exportingFormat, setExportingFormat] = useState(null);
  const [error, setError] = useState(null);

  // Resizable preview/textarea split (claude/specs/stages/15-edit-step-ux-polish.md). Heights
  // are null until the user first drags/keys the handle — until then, CSS defaults (matching
  // today's fixed 60vh preview / ~10-row textarea) apply, so nothing changes for anyone who
  // never touches the handle.
  const previewWrapperRef = useRef(null);
  const textareaRef = useRef(null);
  const dragRef = useRef(null);
  const [previewHeight, setPreviewHeight] = useState(null);
  const [textareaHeight, setTextareaHeight] = useState(null);

  function resizePanes(previewDelta, textareaBase, previewBase) {
    setPreviewHeight(Math.max(MIN_PANE_HEIGHT, previewBase + previewDelta));
    setTextareaHeight(Math.max(MIN_PANE_HEIGHT, textareaBase - previewDelta));
  }

  function handleResizeStart(event) {
    dragRef.current = {
      startY: event.clientY,
      startPreviewHeight: previewWrapperRef.current.getBoundingClientRect().height,
      startTextareaHeight: textareaRef.current.getBoundingClientRect().height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleResizeMove(event) {
    const drag = dragRef.current;
    if (!drag) return;
    resizePanes(event.clientY - drag.startY, drag.startTextareaHeight, drag.startPreviewHeight);
  }

  function handleResizeEnd() {
    dragRef.current = null;
  }

  function handleResizeKeyDown(event) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP;
    resizePanes(
      delta,
      textareaRef.current.getBoundingClientRect().height,
      previewWrapperRef.current.getBoundingClientRect().height
    );
  }

  async function handleExport(concreteFormat) {
    setExportingFormat(concreteFormat);
    setError(null);
    try {
      const blob = await onExport(concreteFormat);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `document.${concreteFormat}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExportingFormat(null);
    }
  }

  const buttons = FORMAT_BUTTONS[outputType];
  const summary =
    outputType === 'document' ? 'Document (PDF or Word)' : FORMAT_BUTTONS.html[0].label;

  return (
    <section className="panel">
      <button type="button" className="back-link" onClick={onBackToOutput}>
        ← Change output/style
      </button>
      <h2>Edit &amp; Export</h2>
      <p className="format-style-summary">
        Exporting as <strong>{summary}</strong> · <strong>{STYLE_LABELS[stylePreset]}</strong>
      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="document-content-split">
        <div
          className="document-preview-wrapper"
          ref={previewWrapperRef}
          style={previewHeight ? { height: `${previewHeight}px` } : undefined}
        >
          <DocumentPreview
            html={html}
            outputType={outputType}
            stylePreset={stylePreset}
            fontPreset={fontPreset}
            colorPalette={colorPalette}
            codeBlockStyle={codeBlockStyle}
            tableStyle={tableStyle}
            headingStyle={headingStyle}
            pageBreakOnH1={pageBreakOnH1}
            backgroundTheme={backgroundTheme}
          />
        </div>
        <div
          className="resize-handle"
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize the preview and editor panes"
          tabIndex={0}
          onPointerDown={handleResizeStart}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onKeyDown={handleResizeKeyDown}
        />
        <label>
          Document content
          <textarea
            ref={textareaRef}
            value={markdown}
            onChange={(event) => onMarkdownChange(event.target.value)}
            onBlur={onBlurRerender}
            style={textareaHeight ? { height: `${textareaHeight}px` } : undefined}
          />
        </label>
      </div>

      <div className="export-buttons">
        {buttons.map(({ format, label }) => (
          <button
            key={format}
            type="button"
            onClick={() => handleExport(format)}
            disabled={exportingFormat !== null}
          >
            {exportingFormat === format ? 'Exporting…' : `Download ${label}`}
          </button>
        ))}
      </div>
    </section>
  );
}
