// Shared by both apps: which AI enhancement modes are offered differs per app (Slide Deck
// has "notes", Document Converter doesn't), so the mode list is a prop, not hardcoded here.
export default function EnhanceControls({ modes, onEnhance, onRevertAll, revertibleCount, busy }) {
  return (
    <div className="enhance-controls">
      {modes.map((mode) => (
        <button
          key={mode.value}
          type="button"
          onClick={() => onEnhance(mode.value)}
          disabled={busy !== null}
        >
          {busy === mode.value ? 'Working…' : mode.label}
        </button>
      ))}
      {revertibleCount > 0 && (
        <button type="button" className="secondary" onClick={onRevertAll} disabled={busy !== null}>
          Revert all ({revertibleCount})
        </button>
      )}
    </div>
  );
}
