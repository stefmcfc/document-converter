// Must match server/apps/documentConverter/exportService.js's BACKGROUND_THEMES enum.
// HTML-only (claude/specs/html-dark-mode-theme.md §4) — PDF/.docx have no background concept
// (document-style-options-pdf-docx.md §1's white-page invariant).
export const BACKGROUND_THEMES = [
  { value: 'light', label: 'Light', desc: "White page, today's default" },
  { value: 'dark', label: 'Dark', desc: 'Dark page, palette-appropriate accent colors' },
  { value: 'sepia', label: 'Sepia', desc: 'Warm, paper-like tint' },
  {
    value: 'system-auto',
    label: 'System auto',
    desc: "Follows the reader's OS light/dark setting",
  },
  {
    value: 'transparent',
    label: 'Transparent',
    desc: 'No page background fill — for embedding over a colored host page',
  },
];

export default function BackgroundThemeSelector({ backgroundTheme, onChange, disabled = false }) {
  return (
    <div className="background-theme-selector" role="radiogroup" aria-label="Background theme">
      {BACKGROUND_THEMES.map((theme) => (
        <button
          key={theme.value}
          type="button"
          role="radio"
          aria-checked={backgroundTheme === theme.value}
          onClick={() => onChange(theme.value)}
          disabled={disabled}
        >
          <strong>{theme.label}</strong>
          <span>{theme.desc}</span>
        </button>
      ))}
    </div>
  );
}
