import { LAYOUTS } from './styleLayoutPreference';

const OPTIONS = [
  { value: LAYOUTS.CLASSIC, label: 'Classic' },
  { value: LAYOUTS.SHEET, label: 'Sheet' },
];

// Visible to every user, not a hidden dev flag (claude/specs/style-step-sheet-layout.md §6) —
// anyone can compare the two style-step layouts. Same radiogroup pattern as the other
// selectors, deliberately small (label-only, no description text) since this is a meta-choice
// about the step itself, not a document style choice.
export default function StyleLayoutToggle({ layout, onChange }) {
  return (
    <div className="style-layout-toggle" role="radiogroup" aria-label="Style step layout">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={layout === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
