// Persists the style step's layout choice (claude/specs/style-step-sheet-layout.md §6) —
// client-only, no server persistence, same "unopted default reproduces prior behavior"
// principle as client/src/shared/palettes.js. Pure functions rather than a hook: StyleStep.jsx
// reads the stored value once via a lazy useState initializer (synchronous, no flash to guard
// against, unlike PaletteSwitcher's useLayoutEffect — this drives React render output
// directly, not an out-of-band DOM mutation).
const STORAGE_KEY = 'document-converter-style-layout';

export const LAYOUTS = { CLASSIC: 'classic', SHEET: 'sheet' };

export function getStoredLayout() {
  try {
    return localStorage.getItem(STORAGE_KEY) === LAYOUTS.SHEET ? LAYOUTS.SHEET : LAYOUTS.CLASSIC;
  } catch {
    // localStorage unavailable (private browsing, disabled) — default, still usable this
    // session, just won't persist across reloads.
    return LAYOUTS.CLASSIC;
  }
}

export function setStoredLayout(layout) {
  try {
    localStorage.setItem(STORAGE_KEY, layout);
  } catch {
    // Same as above — not persisting is an acceptable degradation, not an error to surface.
  }
}
