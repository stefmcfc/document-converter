# Stage 10 — Document style options (Part 1: PDF/Word), client

**Status:** 📋 Planned, not started.

## Summary

Client half of `claude/specs/document-style-options-pdf-docx.md`: the three new selector
components, `StyleStep.jsx`'s format-conditional rendering, `DocumentPreview.jsx`'s new
`data-*`-driven CSS, and state wiring through `DocumentConverterApp.jsx`/`api.js`. Depends on
stage 9 (server) shipping first — this stage's `api.js`/component work assumes the `/export`
contract from stage 9 already exists.

**Full implementation spec:**
[`claude/specs/document-style-options-pdf-docx.md`](../document-style-options-pdf-docx.md) §6.

## Planned delivery

- `client/src/apps/documentConverter/FontPresetSelector.jsx` (+ test)
- `client/src/apps/documentConverter/ColorPaletteSelector.jsx` (+ test)
- `client/src/apps/documentConverter/HeadingStyleSelector.jsx` (+ test)
- `StyleStep.jsx` — render the three new selectors + a page-break checkbox only when
  `format` is `docx`/`pdf`; unchanged when `format` is `html`.
- `DocumentPreview.jsx` — `format`/`fontPreset`/`colorPalette`/`headingStyle`/`pageBreakOnH1`
  props → `data-*` attributes.
- `client/src/index.css` — new `.document-preview:not([data-format='html'])` rules
  (`--doc-accent`/`--doc-accent-soft`/`--doc-font`, per-`headingStyle` rules, table/`pre`/`a`
  color rules, dashed page-break marker).
- `DocumentConverterApp.jsx` — new state (defaults: `system-sans` / `default` / `plain` /
  `false`), threaded to `StyleStep`, `EditExportStep`, `exportDocument()`.
- `api.js` — `exportDocument` passes the four new fields through.

## Acceptance criteria (EARS)

Copied from `claude/specs/document-style-options-pdf-docx.md` §9 — see that file for full
context per criterion.

14. WHEN the chosen format (Step 2) is `docx` or `pdf`, THE style step SHALL show font, color
    palette, heading style, and page-break controls in addition to the existing style-preset
    picker. [M]
15. WHEN the chosen format is `html`, THE style step SHALL show only today's existing
    style-preset picker — no new controls. [M]
16. THE live preview SHALL visually reflect the currently selected font/palette/heading-style/
    page-break choices when the format is `docx`/`pdf`, and SHALL be unaffected by them when
    the format is `html`. [M]
17. Default values for all four new controls SHALL reproduce today's plain, uncolored heading
    look with no forced page breaks. [A]

## Delivered

_Not yet started._

## Follow-up (tracked, not blocking)

- Manual verification pass across representative palette/heading-style/font/page-break
  combinations (spec §10 build-order item 3), `README.md` updates for the new `/export`
  fields, and ticking this item in `claude/ROADMAP.md` once picked up there — do this once
  stage 10 itself is otherwise done, per `AGENTS.md`'s Definition of Done.
