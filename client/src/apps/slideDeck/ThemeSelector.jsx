// Must match server/apps/slideDeck/exportService.js's registered deck-theme preset ids.
export const THEMES = ['light', 'dark', 'gradient'];

export default function ThemeSelector({ theme, onChange }) {
  return (
    <div className="theme-selector" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          data-theme={t}
          className={theme === t ? 'theme-option theme-option-current' : 'theme-option'}
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
