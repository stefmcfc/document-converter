# Stage 4 — Document Converter App

**Status:** ✅ Built on `feature/document-converter`, merging to `main` after the
2026-08-11 review pass below.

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
  stage 6)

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
  pull one back into scope before build starts. _Resolved at build kickoff: built with the
  spec's defaults (degrade to plain text); revisit post-v1 if it grates._
- Exact preset token values (fonts/line-height/margins) — reasonable defaults chosen, not
  designed. _Resolved the same way: shipped the spec's values._

## Delivered (2026-08-10)

Everything in "Planned delivery" above, as specced, plus:

- 43 new server tests (AST written test-first per the spec's build order, `.docx` verified
  by unzipping and asserting on `word/document.xml`, both API surfaces over real HTTP,
  rate-limit behaviour) and 18 new client tests — `npm test` totals 114 server + 68 client,
  all green, lint clean.
- `jszip` added as a devDependency (no install scripts) for the `.docx` XML assertions —
  it's already `docx`'s own zip library, so no new transitive surface.
- `.claude/skills/verify/SKILL.md` — the end-to-end launch/drive recipe learned during
  verification, so future sessions skip the cold start.
- README (Document Converter features + API table, AI-data-flow disclosure now covers both
  apps) and RUNBOOK (Document Converter export QA checklist, `PORT` env-override
  troubleshooting entry) updated.

Deviations from the spec, all minor:

- The enhance step lives inline in `DocumentConverterApp.jsx` rather than a separate
  `EnhanceStep.jsx` — the spec's file list didn't include one, and with a single document
  (no per-slide list) it's ~30 lines of JSX.
- EARS 14 ("share slide-deck's per-IP rate limit") implemented as the spec §6 clarifies:
  the same `expensiveLimiter` shape/config per app, not one shared counter across apps —
  each app's `/enhance`+`/export` pool is tracked separately.

Verification: full end-to-end pass per the stage-3 lesson — drove the real UI with Puppeteer
(paste → preview → edit-on-blur → real AI improve → revert → all 3 formats downloaded
through the browser and signature/content-checked, exported HTML opened standalone),
screenshots confirmed the app is actually styled, and probed the API surface (malformed
JSON, typo'd preset, oversized body, wrong-extension upload — all clean 4xx, no stack
traces). Remaining [M] item for the check-in: open the exported `.docx` in real
Word/LibreOffice — its XML structure is verified, but no Word install was available to
double-click it.

## Bugs found reviewing against real-world Markdown (2026-08-11)

Driving the app with a large third-party Markdown sample (GFM footnotes, tables, blockquotes,
inline `<dl>`/`<dt>`/`<dd>` HTML) surfaced rendering gaps the automated tests' smaller fixtures
hadn't hit, all fixed on this branch before merge:

- **Footnotes didn't work at all** — `marked` has no built-in footnote support, so `[^label]`
  references and `[^label]: ...` definitions rendered as literal bracket text, not links.
  Fixed in `server/shared/markdown.js` via the `marked-footnote` extension, scoped to a
  dedicated `Marked` instance used only by `render()` — `markdownAst.js`'s `.docx` path still
  calls the plain `marked.lexer()` unmodified, so footnotes still degrade to plain text in
  `.docx` output specifically (not fixed; real support there is a separate, larger change).
- **Tables had no borders or header shading** — `marked`'s table HTML has no default styling;
  added borders and a light header background to both the client preview
  (`client/src/index.css`) and the HTML/PDF export CSS (`documentConverter/exportService.js`).
- **Blockquotes were hard to scan** — added a light background tint alongside the existing
  left border, same two places.
- **Inline `<dl>`/`<dt>`/`<dd>` had zero styling** — browsers render them as plain
  undifferentiated text; added bold-italic `dt` (matching GitHub's own gist renderer) and
  indented `dd`.
- **Step panels wasted most of the browser window** — every step (`.panel`) was capped at
  720px regardless of viewport, which was especially wasteful once a full document/slide
  preview is on screen. Raised to 1080px for all four steps of both apps (`.home` keeps its
  own 720px cap — it's just a nav list); `.document-preview`'s height cap changed from a fixed
  `24rem` to `60vh` so it also grows on taller windows.

All four rendering fixes mirrored onto `.slide-preview` too, not just `.document-preview` —
same shared `render()` pipeline, same bug would otherwise resurface there. New tests added in
`server/tests/markdown.test.js` for footnote rendering and sanitization; `npm test`/
`npm run lint` still green. `marked-footnote` added as a new runtime dependency (no
postinstall scripts).

## Lesson carried in from stage 3

Passing `npm test`/`npm run lint` isn't sufficient sign-off — stage 3 shipped with zero CSS
despite full test coverage, because nothing exercised the app in a real browser. Before this
stage is marked done, actually run the app end-to-end (see `RUNBOOK.md`), not just the
automated suite.

## AI enhancement removed (2026-08-11)

Post-v1: `improve`/`expand` AI enhancement (EARS 7–10 above, and the enhance/revert UI behind
EARS 16/18) was removed from this app entirely — see
`claude/specs/remove-document-converter-ai-enhancement.md` for motivation and mechanism. Slide
Deck's AI enhancement is unaffected. The EARS criteria above are left as-is; they describe what
stage 4 actually shipped, not the app's current behavior. `/api/documents/*` now exposes only
`/upload`, `/render`, `/export`.

Removed: the `/enhance` route and its schema/prompts in `routes.js`; `EnhanceControls` usage,
enhance/revert state, and the `enhancementAvailable` health check in the client's
`DocumentConverterApp.jsx`/`EditExportStep.jsx`/`api.js`. Kept unchanged: `aiService.js`,
`EnhanceControls.jsx` (both still used by Slide Deck), all export/style-preset code.

5 server tests and 3 client tests deleted; 2 rewritten to exercise a different route (the
stack-trace-leak test moved from `/enhance` to `/export`, since `/enhance` no longer exists).
`npm test` (121 server + 90 client) and `npm run lint` green after the removal.
