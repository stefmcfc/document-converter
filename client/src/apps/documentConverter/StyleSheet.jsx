import { useEffect } from 'react';

// Dismissible right-side drawer for the sheet layout (claude/specs/style-step-sheet-layout.md
// §7). Renders null when closed — no hidden DOM, no CSS-only show/hide — so there's nothing
// for a screen reader or a query to find until it's actually open.
export default function StyleSheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="style-sheet-backdrop" onClick={onClose}>
      <aside
        className="style-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="style-sheet-header">
          <h2>{title}</h2>
          <button type="button" className="style-sheet-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="style-sheet-body">{children}</div>
      </aside>
    </div>
  );
}
