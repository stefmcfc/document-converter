import { describe, test, expect } from 'vitest';
import { PALETTES, DEFAULT_PALETTE_ID, getPalette, hoverColor } from './palettes';

describe('palettes', () => {
  test('includes ten palettes with unique ids', () => {
    expect(PALETTES).toHaveLength(10);
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(10);
  });

  test('the default palette id matches an entry in the list', () => {
    expect(PALETTES.some((p) => p.id === DEFAULT_PALETTE_ID)).toBe(true);
  });

  test('getPalette returns the matching entry', () => {
    expect(getPalette('teal')).toEqual({
      id: 'teal',
      name: 'Teal',
      accent: '#0F7A82',
      accentSoft: '#D2FAF7',
    });
  });

  test('getPalette falls back to the default for an unknown id', () => {
    expect(getPalette('not-a-real-id').id).toBe(DEFAULT_PALETTE_ID);
  });

  test('hoverColor darkens the default accent by roughly 15%, close to the original hand-picked hover shade', () => {
    expect(hoverColor('#2563eb').toLowerCase()).toBe('#1f54c8');
  });

  test('hoverColor stays a valid 6-digit hex for every palette accent', () => {
    for (const palette of PALETTES) {
      expect(hoverColor(palette.accent)).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
