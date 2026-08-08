import { useEffect, useRef, useState } from 'react';

// Fresh build guided by the old project's presenting.md spec (AC-1..10) — that work was
// never merged there, so this isn't a port. Notes are shown as plain text, not
// markdown-rendered: AC-10 requires no new API requests when presenting, and rendering
// would need either a server round-trip or a second markdown dependency client-side for a
// few short sentences — not worth it.
export default function PresenterMode({ slides, startId, onExit }) {
  const startIndex = Math.max(
    0,
    slides.findIndex((slide) => slide.id === startId)
  );
  const [index, setIndex] = useState(startIndex);
  const [notesVisible, setNotesVisible] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
    function handleFullscreenChange() {
      if (!document.fullscreenElement) onExit();
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount/unmount only
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ':
          setIndex((i) => Math.min(i + 1, slides.length - 1));
          event.preventDefault();
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          setIndex((i) => Math.max(i - 1, 0));
          break;
        case 'Home':
          setIndex(0);
          break;
        case 'End':
          setIndex(slides.length - 1);
          break;
        case 'n':
        case 'N':
          setNotesVisible((visible) => !visible);
          break;
        case 'Escape':
          onExit();
          break;
        default:
          break;
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, onExit]);

  const slide = slides[index];
  const hasNotes = typeof slide.notes === 'string' && slide.notes.trim() !== '';

  return (
    <div
      className="presenter-mode"
      ref={containerRef}
      onClick={() => setIndex((i) => Math.min(i + 1, slides.length - 1))}
    >
      <div className="presenter-slide" dangerouslySetInnerHTML={{ __html: slide.html }} />
      <div className="presenter-counter">
        {index + 1} / {slides.length}
      </div>
      {notesVisible && (
        <div className="presenter-notes">
          {hasNotes ? slide.notes : <em>No notes for this slide.</em>}
        </div>
      )}
    </div>
  );
}
