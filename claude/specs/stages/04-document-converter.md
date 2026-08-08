# Stage 4 — Document Converter App

**Status:** 📝 Spec drafted (`2bcd45b`), awaiting review before implementation.

## Summary

The second app: Markdown kept as one continuous document (no slide/chunk concept),
previewed, optionally AI-enhanced (improve/expand only), styled via a document preset, and
exported as HTML, Word (`.docx`), or a document-style PDF.

**Full implementation spec:** [`claude/specs/document-converter.md`](../document-converter.md)
— rendering pipeline, the Markdown→AST extraction feeding the `.docx` builder, the
`document-style` preset shape, API contract, export formats, and client component layout.
This doc tracks delivery status; keep the acceptance criteria below in sync with the source
spec if either changes.

## Planned delivery

- `server/apps/documentConverter/{markdownAst,docxBuilder,exportService,routes}.js`
- `document-style` preset set (`formal-report`, `compact-outline`) via the existing
  `server/shared/presets.js`
- `client/src/apps/documentConverter/{DocumentConverterApp,DocumentPreview,
StylePresetSelector,ExportStep,api}.jsx/js`
- Route: `/document-converter/*` in `main.jsx` (not yet linked from `Home.jsx` — that's
  stage 5)

## Acceptance criteria (EARS)

Copied from `claude/specs/document-converter.md` §10 — see that file for full context per
criterion.

### Rendering & AST

1. WHEN `/api/documents/render` receives Markdown, THE server SHALL return sanitized HTML via
   the existing shared `render()`, with no slide/section splitting applied. [A]
2. WHEN Markdown containing headings, paragraphs, single-level lists, blockquotes, fenced
   code, and inline bold/italic/code/links is exported as `.docx`, THE output SHALL contain
   one Word paragraph/heading per corresponding AST node with native formatting preserved. [A]
3. WHERE Markdown contains a table, an image, or a nested list, THE `.docx` builder SHALL NOT
   throw — unsupported structure SHALL degrade to its flattened/plain-text form. [A]

### Style presets

4. THE server SHALL expose at least 2 `document-style` presets. [A]
5. IF `stylePreset` is invalid, THEN THE server SHALL respond 400 with the standard shape. [A]
6. WHEN the same document is exported as `.docx`, HTML, and PDF with the same `stylePreset`,
   THE heading/body font and margin SHALL be visually consistent across all three. [M]

### AI enhancement

7. WHEN `/enhance` is called with `improve`/`expand` and enhancement is available, THE server
   SHALL return the whole document rewritten accordingly. [A]
8. IF `mode` is anything else (e.g. `"notes"`), THEN THE server SHALL respond 400. [A]
9. IF the AI provider is unavailable, THEN `/enhance` SHALL respond 503. [A]
10. WHEN enhancement fails or returns unusable output, THE original markdown SHALL be
    unchanged in the response. [A]

### Export

11. WHEN `format: "html"` is requested, THE response SHALL be a single self-contained file. [A]
12. WHEN `format: "docx"` is requested, THE response SHALL be a valid, openable `.docx`
    file. [A/M]
13. WHEN `format: "pdf"` is requested, THE response SHALL be a valid multi-page PDF (not
    one-page-per-heading). [A]
14. `/enhance` and `/export` SHALL share slide-deck's per-IP rate limit. [A]

### Client

15. THE preview step SHALL render the whole document in one scrollable panel. [M]
16. Improve/expand SHALL offer revert, mirroring slide-deck's revert UX. [M]
17. THE export step SHALL offer HTML/DOCX/PDF and a style-preset choice, disabling download
    while a request is in flight. [M]
18. WHERE enhancement is unavailable, THE enhance step SHALL show the same unavailable-notice
    pattern as slide-deck. [M]

## Open questions for review

- `.docx` scope (tables/images/nested lists explicitly out for v1) — confirm acceptable, or
  pull one back into scope before build starts.
- Exact preset token values (fonts/line-height/margins) — reasonable defaults chosen, not
  designed.

## Lesson carried in from stage 3

Passing `npm test`/`npm run lint` isn't sufficient sign-off — stage 3 shipped with zero CSS
despite full test coverage, because nothing exercised the app in a real browser. Before this
stage is marked done, actually run the app end-to-end (see `RUNBOOK.md`), not just the
automated suite.
