import { describe, test, expect, beforeEach, vi } from 'vitest';
import { LAYOUTS, getStoredLayout, setStoredLayout } from './styleLayoutPreference';

beforeEach(() => {
  localStorage.clear();
});

describe('styleLayoutPreference', () => {
  // claude/specs/style-step-sheet-layout.md §9 EARS 6.
  test('defaults to classic when nothing is stored', () => {
    expect(getStoredLayout()).toBe(LAYOUTS.CLASSIC);
  });

  test('round-trips a stored value', () => {
    setStoredLayout(LAYOUTS.SHEET);
    expect(getStoredLayout()).toBe(LAYOUTS.SHEET);
  });

  test('an unrecognized stored value falls back to classic', () => {
    localStorage.setItem('document-converter-style-layout', 'not-a-real-layout');
    expect(getStoredLayout()).toBe(LAYOUTS.CLASSIC);
  });

  test('a throwing localStorage falls back to classic instead of throwing', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(getStoredLayout()).toBe(LAYOUTS.CLASSIC);
    spy.mockRestore();
  });

  test('a throwing localStorage on write does not throw', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => setStoredLayout(LAYOUTS.SHEET)).not.toThrow();
    spy.mockRestore();
  });
});
