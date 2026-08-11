# Stage 10 — Document style options (Part 1: PDF/Word), client

**Status:** ✅ Done. Built on `feature/document-style-options-pdf-docx`, same branch as
stage 9.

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

## Delivered (2026-08-11)

Everything in "Planned delivery" above, as specced, no deviations.

- 15 new client tests: `FontPresetSelector.test.jsx`, `ColorPaletteSelector.test.jsx`,
  `HeadingStyleSelector.test.jsx` (3 each, mirroring `StylePresetSelector.test.jsx`'s
  pattern), plus new cases added to `DocumentPreview.test.jsx` (data attributes), `StyleStep
.test.jsx` (EARS 14-16: conditional rendering per format, preview reflects the new
  choices), `api.test.js` (print-style fields included for docx/pdf, omitted for html), and
  `DocumentConverterApp.test.jsx` (two new integration tests: conditional controls across the
  full route flow, and a full click-through confirming font/palette/heading-style/page-break
  selections reach `exportDocument`'s call args unchanged). `npm test`: 142 server (unchanged
  from stage 9) + 107 client (was 90), all green; `npm run lint` clean.
- `README.md` updated: Document Converter features list and the `/api/documents/*` table now
  document `fontPreset`/`colorPalette`/`headingStyle`/`pageBreakOnH1` and when they're
  required. `RUNBOOK.md`'s Document Converter export QA checklist gained a spot-check entry
  for the new options (the full palette × heading-style × font matrix is too large to
  exhaustively click through manually, so it calls out a representative subset instead).
- Manual verification against the real dev server (`.claude/skills/verify`), driven with
  Puppeteer:
  - Screenshot of the style step with `format: "pdf"`, `fontPreset: "classic-serif"`,
    `colorPalette: "purple"`, `headingStyle: "shaded"`, `pageBreakOnH1` checked — confirmed
    all four new controls render, and the live preview correctly shows purple shaded
    headings spanning the full content width, purple table borders/header/text, an
    underlined purple link, and a purple-tinted code block, all in the serif font — matching
    the PDF output visually verified in stage 9.
  - Switching format back to `html` confirmed the new controls disappear entirely (EARS 15),
    with no residual styling leaking into that preview.
  - Intercepted the real `/api/documents/export` network request from a live click-through
    (not a mock) and confirmed the POST body carried the exact selections made through the
    UI: `{"format":"pdf","stylePreset":"formal-report","fontPreset":"system-sans",
"colorPalette":"amber","headingStyle":"coloured","pageBreakOnH1":true}` — end-to-end
    proof the click handlers, lifted state, and `api.js` wiring all agree.
  - Confirmed the export response itself came back `200 application/pdf`. Note: verifying
    the downloaded file landed on disk via Puppeteer's CDP `Browser.setDownloadBehavior` was
    unreliable in this environment (a pre-existing blob-URL-download quirk unrelated to this
    stage's changes — the mechanism itself is untouched, unchanged code from stage 4) — relied
    on the request/response network evidence above plus stage 9's direct
    `exportDocx`/`exportPdf` verification instead of chasing that harness issue further.

No deviations from the spec.
