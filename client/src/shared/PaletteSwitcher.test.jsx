import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PaletteSwitcher from './PaletteSwitcher';
import { getPalette, hoverColor } from './palettes';

const STORAGE_KEY = 'markdown-converter:accent-palette';

function currentAccentVars() {
  const style = document.documentElement.style;
  return {
    accent: style.getPropertyValue('--ui-accent'),
    accentSoft: style.getPropertyValue('--ui-accent-soft'),
    accentHover: style.getPropertyValue('--ui-accent-hover'),
  };
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.style.removeProperty('--ui-accent');
  document.documentElement.style.removeProperty('--ui-accent-soft');
  document.documentElement.style.removeProperty('--ui-accent-hover');
});

describe('PaletteSwitcher', () => {
  test('defaults to the Default palette and applies its colors with no stored preference', () => {
    render(<PaletteSwitcher />);

    expect(screen.getByRole('combobox', { name: /accent color palette/i })).toHaveValue('default');
    const defaultPalette = getPalette('default');
    expect(currentAccentVars()).toEqual({
      accent: defaultPalette.accent,
      accentSoft: defaultPalette.accentSoft,
      accentHover: hoverColor(defaultPalette.accent),
    });
  });

  test('reads a previously stored palette on mount instead of defaulting', () => {
    window.localStorage.setItem(STORAGE_KEY, 'teal');
    render(<PaletteSwitcher />);

    expect(screen.getByRole('combobox', { name: /accent color palette/i })).toHaveValue('teal');
    expect(currentAccentVars().accent).toBe(getPalette('teal').accent);
  });

  test('selecting a palette updates the CSS custom properties and persists the choice', async () => {
    const user = userEvent.setup();
    render(<PaletteSwitcher />);

    await user.selectOptions(
      screen.getByRole('combobox', { name: /accent color palette/i }),
      'Grey'
    );

    const grey = getPalette('grey');
    expect(currentAccentVars()).toEqual({
      accent: grey.accent,
      accentSoft: grey.accentSoft,
      accentHover: hoverColor(grey.accent),
    });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('grey');
  });

  test('lists every palette by name', () => {
    render(<PaletteSwitcher />);
    for (const name of [
      'Default',
      'Teal',
      'Blue',
      'Purple',
      'Pink',
      'Red',
      'Orange',
      'Amber',
      'Green',
      'Grey',
    ]) {
      expect(screen.getByRole('option', { name })).toBeInTheDocument();
    }
  });
});
