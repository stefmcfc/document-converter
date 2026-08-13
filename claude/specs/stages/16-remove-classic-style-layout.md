# Stage 16 — Remove the classic style-step layout

**Status:** ✅ Done. Built on `feature/remove-classic-style-layout`.

**Mini stage:** spec folded into this stage doc rather than a separate `claude/specs/*.md`
file — a deletion/simplification, not a new mechanism, and the decision itself was already
anticipated and explicitly deferred by `claude/specs/style-step-sheet-layout.md` §2 ("picking a
permanent default is a follow-up decision after comparing them").

## Summary

The style step shipped two layouts (`style-step-sheet-layout.md`): "classic" (every control
inline, stacked above the preview) and "sheet" (a dismissible right-side drawer), switchable via
a visible, localStorage-persisted toggle. With `style-panel-expansion.md`'s additions (more
document styles, fonts, a third table-style option, and the panel growing to 7 sections), the
inline stack got too long to be a credible everyday choice — so "sheet" becomes the only layout,
removing the toggle and the choice entirely rather than leaving a worse option selectable.

## Removed

- `client/src/apps/documentConverter/StyleLayoutToggle.jsx` + its test — the visible
  classic/sheet radio toggle.
- `client/src/apps/documentConverter/styleLayoutPreference.js` + its test — the
  `localStorage`-backed layout preference (`document-converter-style-layout` key).
- `StyleStep.jsx`'s classic branch (`{layout === LAYOUTS.CLASSIC && <StyleOptionsPanel .../>}`)
  and the `layout` state driving which branch rendered.
- `.style-layout-toggle` CSS rules in `client/src/index.css`.

## Changed

- `StyleStep.jsx`: always renders the "Customize style" trigger button + `StyleSheet` drawer,
  starting open (`useState(true)`, unconditional now — previously only set on switching into
  sheet layout). No behavior change for anyone who already had "sheet" as their stored
  preference; anyone still on "classic" (the previous default) now sees the drawer instead.
- `StyleOptionsPanel.jsx`'s header comment — no longer describes two render sites, just notes
  the component is still its own file as a legacy of once having two.
- `README.md`'s Document Converter feature list.

## Acceptance criteria (EARS-lite)

1. THE style step SHALL render the "Customize style" trigger and drawer unconditionally — no
   layout toggle, no inline copy of the controls. [A]
2. THE drawer SHALL start open on every mount, matching the sheet layout's previous default
   open-on-first-use behavior. [A]
3. Closing and reopening the drawer SHALL NOT reset any style selection. [A]
4. `localStorage`'s `document-converter-style-layout` key SHALL no longer be read or written. [A]

## Delivered (2026-08-13)

Everything above, as built, no deviations.

- 4 files deleted (`StyleLayoutToggle.jsx`/`.test.jsx`, `styleLayoutPreference.js`/`.test.js`).
- `StyleStep.test.jsx`: removed the classic-default and localStorage-persistence tests (the
  mechanisms they tested no longer exist); rewrote the remaining sheet-focused tests to not
  first click a now-nonexistent "Sheet" radio.
- `npm test`: 158 server (unchanged) + 136 client (was 145: -9 from the 2 deleted test files
  plus the trimmed `StyleStep.test.jsx`); `npm run lint` clean.
