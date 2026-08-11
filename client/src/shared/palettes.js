// Fixed accent palettes for the app-chrome color switcher (claude/specs/accent-palette-switcher.md).
// Each palette authors exactly two colors — `accent` (solid-fill/primary usage, white text) and
// `accentSoft` (pale-tint/secondary usage, accent-colored text, and the page background).
// `accentHover`, used for primary button hover, is derived rather than authored (see
// hoverColor below).
export const PALETTES = [
  // accentSoft is today's actual page-background gray, not blue-tinted #eff6ff (which was
  // this project's original *button-hover* tint only) — accentSoft now also drives the page
  // background, and "Default" must still reproduce today's exact look pixel-for-pixel.
  { id: 'default', name: 'Default', accent: '#2563EB', accentSoft: '#F5F6FA' },
  { id: 'teal', name: 'Teal', accent: '#0F7A82', accentSoft: '#D2FAF7' },
  { id: 'blue', name: 'Blue', accent: '#2653EB', accentSoft: '#DCE7FD' },
  { id: 'purple', name: 'Purple', accent: '#8B2FD1', accentSoft: '#F1E5FC' },
  { id: 'pink', name: 'Pink', accent: '#D6266E', accentSoft: '#FCE4F1' },
  { id: 'red', name: 'Red', accent: '#DC2626', accentSoft: '#FCE1DE' },
  { id: 'orange', name: 'Orange', accent: '#BE490A', accentSoft: '#FDEAD1' },
  { id: 'amber', name: 'Amber', accent: '#966C09', accentSoft: '#FDF3C6' },
  { id: 'green', name: 'Green', accent: '#177D42', accentSoft: '#DBF6E3' },
  { id: 'grey', name: 'Grey', accent: '#4B5563', accentSoft: '#ECEDF0' },
];

export const DEFAULT_PALETTE_ID = 'default';

const HOVER_MIX_TOWARD_BLACK = 0.15;

// Mirrors today's hand-picked #2563eb -> #1d4ed8 button-hover relationship (roughly 15%
// darker), applied uniformly so every palette gets a matching hover shade without authoring
// a third color by hand.
export function hoverColor(hex) {
  const value = hex.replace('#', '');
  const channel = (start) => {
    const darkened = parseInt(value.slice(start, start + 2), 16) * (1 - HOVER_MIX_TOWARD_BLACK);
    return Math.round(darkened).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export function getPalette(id) {
  return (
    PALETTES.find((palette) => palette.id === id) ??
    PALETTES.find((palette) => palette.id === DEFAULT_PALETTE_ID)
  );
}
