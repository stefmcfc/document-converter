# Stage 3 — Slide Deck App

**Status:** ✅ Done — `e662c88`, `78011b9`, `d670293`, `1931b91`; bugs found and fixed during
pre-stage-4 verification: `ae8e922`, `59e54f7` (see Notes).

## Summary

Full parity with the predecessor project's core loop: paste/upload Markdown → chunk into
slides → preview with 3 themes → AI enhance (improve/expand/speaker notes, revertible) →
present full-screen → export as PDF or an interactive HTML slideshow with optional speaker
notes.

## Delivered

**Server** (`server/apps/slideDeck/`):

- `markdownParser.js` — splits on `---` horizontal rules, falling back to `#`/`##` headings;
  both ignored inside fenced code blocks; setext-heading `---` correctly not treated as a
  delimiter.
- `slideGenerator.js` — chunk → `{ id, title, content, html, notes }`, title extracted from
  the chunk's first heading if present, HTML via the shared sanitized `render()`.
- `exportService.js` — `deck-theme` presets (`light`/`dark`/`gradient`, background/
  foreground/accent tokens) registered via `shared/presets.js`; `renderDeckDocument()`
  (self-contained HTML, keyboard nav, hash deep-linking, print CSS for PDF, optional notes
  pages/panel); `exportPdf()` via a lazily-launched, idle-shutdown Puppeteer browser.
- `routes.js` — `/api/slide-deck/{upload,parse,render,enhance,export}`, `zod`-validated,
  `multer` upload (`.md` only, 5 MB cap), rate-limited `enhance`/`export`.

**Client** (`client/src/apps/slideDeck/` + `client/src/shared/`):

- `MarkdownInput.jsx` (shared) — paste or upload.
- `PreviewStep.jsx`/`SlidePreview.jsx`/`ThemeSelector.jsx` — per-slide tabs, live theme-aware
  preview, inline edit with re-render on blur.
- `EnhanceStep.jsx`/`EnhanceControls.jsx` (shared) — improve/expand/notes, per-slide revert
  and revert-all, disabled with a notice when no AI provider is configured.
- `PresenterMode.jsx` — full-screen (Fullscreen API), keyboard nav (`→`/`↓`/`Space`/click,
  `←`/`↑`, `Home`/`End`, `Esc`), notes toggle (`N`), no new network requests while presenting.
- `ExportStep.jsx` — PDF/HTML format choice, optional speaker notes.
- `index.css`/`themes.css` — added after the fact (see Notes) — app chrome plus deck theme
  tokens matching the server's export tokens exactly.

## Acceptance criteria (EARS)

Verification: **[A]** automated (`node:test`/Vitest, 71 + 50 = 121 tests), **[M]** manual —
see `RUNBOOK.md`'s Presenter Mode QA checklist.

### Parsing & rendering

1. WHEN Markdown contains `---` horizontal rules, THE parser SHALL split on those and ignore
   `#`/`##` headings as delimiters. [A]
2. WHEN Markdown contains no `---` HRs, THE parser SHALL fall back to splitting on `#`/`##`
   headings. [A]
3. WHILE inside a fenced code block, THE parser SHALL treat neither `---` nor heading-looking
   lines as delimiters. [A]
4. A `---` immediately following a text line (no blank line) SHALL be treated as a setext
   heading underline, not a delimiter. [A]
5. WHEN a chunk's first line is a heading, THE generated slide's `title` SHALL be that heading
   text, removed from `content`/`html`. [A]

### Preview & themes

6. WHEN the preview step loads, THE first slide SHALL be selected by default. [A]
7. WHEN the user selects a different theme, THE selection SHALL propagate to both the live
   preview and the export step. [A]
8. WHEN slide content is edited and the textarea loses focus, THE slide's `html` SHALL be
   re-rendered via the server. [A]

### AI enhancement

9. WHEN `improve`/`expand`/`notes` is invoked and enhancement is available, THE affected
   slides SHALL update accordingly (`content` for improve/expand, `notes` for notes). [A]
10. WHEN a slide has a pre-enhancement snapshot, THE user SHALL be able to revert it
    individually or all at once. [A]
11. WHILE no AI provider is configured, THE Enhance step SHALL show an unavailable notice
    instead of the enhancement controls. [A]

### Presenter mode

12. WHEN **Present** is activated, THE presenter SHALL open full-screen at the currently
    selected slide, making no new network requests — it reuses existing sanitized `html`. [M]
13. Keyboard nav SHALL match: next (`→`/`↓`/`Space`/click), previous (`←`/`↑`), first/last
    (`Home`/`End`), no wrap-around at either end, exit (`Esc` or leaving fullscreen). [M]
14. `N` SHALL toggle a speaker-notes panel; a slide with no notes SHALL show a placeholder. [M]

### Export

15. WHEN `format: "html"` is requested, THE response SHALL be a single self-contained file
    (no external requests) with the same keyboard nav as presenter mode and hash
    deep-linking. [A]
16. WHEN `format: "pdf"` is requested, THE response SHALL contain one page per slide. [A]
17. WHERE `includeNotes` is true, THE export SHALL include each slide's notes (a notes page
    per slide in PDF, a toggle panel in HTML), rendered through the same sanitize pipeline as
    slide content. [A]
18. IF `theme`, `format`, or `includeNotes` fails validation, THEN THE server SHALL respond
    400 with the standard `{ error }` shape. [A]

## Notes — deviations & bugs found after the fact

- **No stylesheet existed until the first post-build verification pass.** Components already
  referenced classes like `panel`/`slide-preview`, but no CSS file existed and `main.jsx`
  never imported one — every screen rendered as unstyled HTML. Fixed in `ae8e922`
  (`client/src/index.css`, `client/src/themes.css`). This gap — invisible to `npm test` and
  `npm run lint`, only found by actually loading the app in a browser — is the reason this
  `stages/` directory exists: it's what prompted treating "verify the app actually works" as
  a required, trackable step, not just green CI.
- **`server/.env` was silently never loaded.** `dotenv.config()` had no explicit `path`, so it
  resolved relative to `process.cwd()` (repo root under `npm run dev`) instead of
  `server/.env`. Fixed in `59e54f7`.
- Presenter mode is a fresh build informed by the old repo's `presenting.md` spec, not a port
  — that work was never merged in the predecessor project (see `migration-notes.md`).
