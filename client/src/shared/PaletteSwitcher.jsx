import { useLayoutEffect, useState } from 'react';
import { PALETTES, DEFAULT_PALETTE_ID, getPalette, hoverColor } from './palettes';

const STORAGE_KEY = 'markdown-converter:accent-palette';

function readStoredPaletteId() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || DEFAULT_PALETTE_ID;
  } catch {
    // Private browsing / storage disabled — fall back silently, nothing to persist.
    return DEFAULT_PALETTE_ID;
  }
}

function applyPalette(id) {
  const palette = getPalette(id);
  const root = document.documentElement.style;
  root.setProperty('--ui-accent', palette.accent);
  root.setProperty('--ui-accent-soft', palette.accentSoft);
  root.setProperty('--ui-accent-hover', hoverColor(palette.accent));
}

// useLayoutEffect, not useEffect: applies the stored palette before the browser paints, so a
// returning visitor with a non-default palette doesn't see a flash of the default colors.
export default function PaletteSwitcher() {
  const [paletteId, setPaletteId] = useState(readStoredPaletteId);

  useLayoutEffect(() => {
    applyPalette(paletteId);
    try {
      window.localStorage.setItem(STORAGE_KEY, paletteId);
    } catch {
      // Nothing further to do if storage is unavailable — the palette still applies for
      // this page view, it just won't persist.
    }
  }, [paletteId]);

  return (
    <label className="palette-switcher">
      Accent
      <select
        aria-label="Accent color palette"
        value={paletteId}
        onChange={(event) => setPaletteId(event.target.value)}
      >
        {PALETTES.map((palette) => (
          <option key={palette.id} value={palette.id}>
            {palette.name}
          </option>
        ))}
      </select>
    </label>
  );
}
