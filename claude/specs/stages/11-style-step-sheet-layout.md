# Stage 11 — Style step: sheet layout, section headers, copy fixes

**Status:** ✅ Done. Built on `feature/document-style-options-pdf-docx`, same branch as
stages 9–10.

## Summary

UX pass on the style step built in stages 9–10: section headers on every control, a font
preview on the font picker, a copy fix on the style-preset descriptions, a 5th "Shaded +
Lined" heading style, and an alternative dismissible-sheet layout behind a user-visible,
`localStorage`-persisted toggle. Post-v1 `claude/ROADMAP.md` work, numbered sequentially per
`claude/specs/stages/README.md`'s note on stages 9+.

**Full implementation spec:**
[`claude/specs/style-step-sheet-layout.md`](../style-step-sheet-layout.md).

## Planned delivery

- `client/src/apps/documentConverter/StylePresetSelector.jsx` — description copy fix.
- `client/src/apps/documentConverter/FontPresetSelector.jsx` — per-option font preview.
- `client/src/apps/documentConverter/HeadingStyleSelector.jsx` — `shaded-lined` entry.
- `server/apps/documentConverter/exportService.js` / `docxBuilder.js` — `shaded-lined` support.
- `client/src/apps/documentConverter/StyleOptionsPanel.jsx` (new) — shared section-headers
  content, extracted from `StyleStep.jsx`.
- `client/src/apps/documentConverter/styleLayoutPreference.js` (new) — `localStorage` helpers.
- `client/src/apps/documentConverter/StyleLayoutToggle.jsx` (new).
- `client/src/apps/documentConverter/StyleSheet.jsx` (new) — dismissible drawer chrome.
- `StyleStep.jsx` — wires the toggle + both layouts.
- `client/src/index.css` — section headers, font-preview, `shaded-lined`, sheet/backdrop/
  trigger/toggle styles.

## Acceptance criteria (EARS)

Copied from `claude/specs/style-step-sheet-layout.md` §9 — see that file for full context.

1. Every control gets a header, identical text in both layouts. [A]
2. `StylePresetSelector` descriptions no longer mention font. [A]
3. `FontPresetSelector` buttons render each label in that option's font. [A]
4. Heading-style selector offers `shaded-lined` alongside the existing four. [A]
5. `headingStyle: "shaded-lined"` shows both effects in PDF/`.docx` output. [A/M]
6. No stored preference → classic layout (unopted default unchanged). [A]
7. Layout choice persists across reload and step navigation. [A]
8. Sheet layout: no inline controls, everything in the dismissible sheet. [M]
9. Sheet closes via ×/backdrop/Escape, reopens via the trigger. [M]
10. Closing the sheet doesn't hide Back/Continue or reset chosen values. [A/M]
11. Both layouts render identical `StyleOptionsPanel` content for the same props. [A]

## Delivered (2026-08-11)

Everything in "Planned delivery" above, as specced, no deviations.

- 30 new/updated client tests: `styleLayoutPreference.test.js` (5, incl. `localStorage`
  throwing), `StyleLayoutToggle.test.jsx` (2), `StyleSheet.test.jsx` (5, incl. backdrop-vs-
  inside-click and Escape), `StyleOptionsPanel.test.jsx` (3), plus new cases in
  `StylePresetSelector.test.jsx` (copy fix), `FontPresetSelector.test.jsx` (font preview),
  `HeadingStyleSelector.test.jsx` (`shaded-lined`), `StyleStep.test.jsx` (6 new: EARS 6-10 —
  default layout, switching hides inline controls, close/reopen preserves values, Back/
  Continue survive a closed sheet, persistence across remount), and one `DocumentConverterApp
.test.jsx` selector fix (disambiguating "Shaded" from "Shaded + Lined" in an existing
  integration test). Server: 4 new tests across `documentConverter.docxBuilder.test.js`/
  `documentConverter.exportService.test.js` for `shaded-lined`. `npm test`: 145 server
  (unchanged) + 130 client (was 107), all green; `npm run lint` clean.
- `README.md`/`RUNBOOK.md` updated: `shaded-lined` added to the documented `headingStyle`
  enum, the sheet-layout toggle described as a feature, and a QA checklist entry for
  exercising both layouts.
- Manual verification against the real dev server, driven with Puppeteer, screenshots
  confirmed:
  - Classic layout: all five section headers present in order (Document Style/Font/Palette/
    Header Styling/Page Breaks), style-preset descriptions no longer mention font, each font
    button's label renders in that font (confirmed via computed `font-family`, not just the
    inline `style` attribute), "Shaded + Lined" present as a 5th heading-style option.
  - Switching to Sheet: drawer opens automatically over a dimmed backdrop, preview and
    Back/Continue stay outside it; closing via the × hides the dialog; reopening via
    "Customize style" restores it without resetting any prior selection; selecting Red +
    Shaded + Lined inside the sheet and closing via `Escape` left the preview showing a red
    shaded band with a red bottom rule on every heading — both effects together, correctly.
  - `localStorage`'s `document-converter-style-layout` held `"sheet"` after a full page
    reload, confirming persistence independent of the (expected, unrelated) loss of in-memory
    document state on reload.

No deviations from the spec.
