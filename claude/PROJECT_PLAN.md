# Document Converter — Project Plan

## 1. Project Overview

A small suite of Markdown-processing tools sharing one input model and one AI-enhancement
service. Markdown is the core content — what differs between apps is what happens to that
Markdown and what it's exported as.

**v1 ships two apps, plus a homepage:**

- **Slide Deck Generator** — Markdown chunked into slides, previewed with themes, enhanced
  with AI (improve/expand/speaker notes), presented full-screen, exported as PDF or an
  interactive HTML slideshow with optional speaker notes. This is the full feature set of the
  predecessor project (`ai-slide-deck-generator-specs`, archived at
  `github.com/stefmcfc/ai-slide-deck-generator-specs`), rebuilt on the new foundation.
- **Document Converter** — Markdown kept as one continuous document, previewed as a document
  (not chunked), enhanced with AI (improve/expand only — no presenter-notes concept),
  exported as self-contained HTML, Word (`.docx`), or a document-style PDF, with a choice of
  style presets.
- **Homepage** — a thin navigation layer in front of both. Deliberately not deeply coupled to
  either app, so a third app (or splitting one out to its own repo later) stays cheap.

What was ported from the old project vs. rebuilt fresh, and why, is captured in the decisions
throughout this file (the bootstrap notes that first worked it out, `migration-notes.md`, were
removed once v1 shipped — see git history if the original reasoning is needed).

**Still true from the predecessor project:**

- No accounts, no database, nothing persisted server-side — all state lives in the browser
  session; uploads are processed in memory only.
- Any OpenAI-compatible provider works for AI enhancement (`OPENAI_BASE_URL`) — enhancement
  is optional; both apps work end-to-end without it.

### Out of Scope (v1) — do not build

- Input formats other than Markdown (txt, HTML, etc.) — this project is Markdown-in only. A
  future format would be a new app, decided on its own merits, not assumed here.
- PPTX export, image support in content, free-form custom CSS/logo branding — style presets
  only for v1 (see Section 6).
- Accounts, persistence, sharing, collaboration.
- Separate synced presenter/audience windows, slide transitions/animations (carried over from
  the old project's presenting spec — still out of scope).
- **Syntax highlighting for fenced code blocks.** Not currently possible without new work:
  `marked` already emits a `language-X` class on the `<code>` element from the fence's info
  string (e.g. ` ```js `), but nothing consumes it — code blocks render as plain monospace
  text everywhere (client preview, HTML/PDF export, `.docx`). Adding it is a real feature, not
  a config flag: a highlighter library (e.g. `highlight.js`/`shiki`) for the client preview
  and HTML/PDF export is a moderate lift; per-token colored runs in `.docx` (`docxBuilder.js`
  currently emits one flat monospace `TextRun` per code line, deliberately, per its own
  comment) would be substantially larger — tokenizing per language and mapping tokens to
  colored `TextRun`s, not a drop-in library call. Candidate for `claude/ROADMAP.md` once it
  exists (post-v1); flagged here in the meantime since that file doesn't exist yet.
- **Consistent visual styling across the app, including a light/dark mode toggle.** Today's
  styling grew per-page as each stage shipped (homepage `.home`, step `.panel`, Slide Deck's
  own per-slide `light`/`dark`/`gradient` themes in `themes.css`) with no shared light/dark
  treatment for the surrounding chrome — Document Converter's style presets have no dark
  variant, and the homepage/panels have no theme concept at all. Worth doing once, deliberately,
  across both apps rather than bolting it onto whichever page is touched next. Candidate for
  `claude/ROADMAP.md` once it exists (post-v1); flagged here in the meantime since that file
  doesn't exist yet.

## 2. Tech Stack

### Backend

- Node.js (≥20), Express 5
- `marked` + `DOMPurify`/`jsdom` — Markdown rendering and sanitization (shared)
- `openai` SDK — AI enhancement, any OpenAI-compatible provider (shared)
- `puppeteer` — PDF export, both apps
- `docx` — Word export (document converter only; new dependency)
- `multer` (memory storage) — file upload
- `express-rate-limit` — expensive-endpoint throttling

### Frontend

- React 19, Vite
- `react-router` — navigation between the homepage and the two apps (new; the old project
  was single-purpose and never needed client-side routing)

### Testing & Quality

- `node:test` — backend (unchanged approach: lightweight, no framework dependency)
- Vitest + React Testing Library — frontend (**new** — the old project had zero client tests
  for its entire life; this time client tests are built alongside the first component, not
  deferred)
- ESLint (flat config, sonarjs + react-hooks), Prettier, GitHub Actions CI

### Dev

- nodemon, concurrently

## 3. Project Structure

One server, one client — not separate deployable apps per tool. The "multiple apps" concept
is a module boundary (`server/apps/*`, `client/src/apps/*`), not a repo/workspace boundary.
This is a deliberate simplicity choice: two small tools sharing most of their infrastructure
don't need independent servers, ports, or CI jobs. If a future app genuinely needs independent
deployment, split it out then — module boundaries make that a mechanical extraction, not a
rewrite.

```
document-converter/
├── server/
│   ├── index.js                    # entry point
│   ├── app.js                      # shared middleware, mounts both apps' routers
│   ├── shared/
│   │   ├── markdown.js             # sanitize + render (marked + DOMPurify) — no splitting
│   │   ├── aiService.js            # provider-agnostic enhancement; mode list passed in per app
│   │   ├── presets.js              # named preset registry — serves deck themes AND document styles
│   │   └── ApiError.js
│   ├── apps/
│   │   ├── slideDeck/
│   │   │   ├── routes.js           # /api/slide-deck/*
│   │   │   ├── markdownParser.js   # ---/heading splitting — slide-deck only, not shared
│   │   │   ├── slideGenerator.js
│   │   │   └── exportService.js    # deck pipeline: Puppeteer, deck themes, notes
│   │   └── documentConverter/
│   │       ├── routes.js           # /api/documents/*
│   │       └── exportService.js    # document pipeline: docx + document HTML/PDF
│   └── tests/
├── client/
│   └── src/
│       ├── main.jsx                 # router setup
│       ├── Home.jsx                 # homepage — links to both apps
│       ├── shared/                  # MarkdownInput, EnhanceControls (mode list as a prop), api client base
│       └── apps/
│           ├── slideDeck/           # preview, ThemeSelector, PresenterMode, export step
│           └── documentConverter/   # preview, StylePresetSelector, export step
├── claude/
│   ├── AGENTS.md                    # working rules (written in stage 4)
│   ├── PROJECT_PLAN.md              # this file — §11/§12 historical since v1 shipped
│   ├── ROADMAP.md                   # governs post-v1 milestones — see note below
│   └── specs/                       # one EARS spec per feature, written before implementation
├── CLAUDE.md                        # points at claude/AGENTS.md — read this first
└── package.json
```

**Note on `ROADMAP.md`:** v1 shipped 2026-08-11 (stages 1–7 complete). `claude/ROADMAP.md` now
exists and governs post-v1 milestones; this plan's Section 11 (Build Order) and Section 12
(Acceptance Checklist) are historical from that point on, kept for the build record rather than
as living documents.

## 4. API Contract

All routes return errors as `{ "error": "message" }`. Shared:

| Method | Endpoint      | Body | Returns                                               |
| ------ | ------------- | ---- | ----------------------------------------------------- |
| GET    | `/api/health` | —    | `{ "status": "ok", "enhancementAvailable": boolean }` |

### Slide Deck (`/api/slide-deck/*`)

Mirrors the predecessor's contract, with the export request reshaped per the deck/document
split already designed in the old repo's `claude/specs/export-formats.md` (never implemented
there — built correctly from day one here instead of retrofitted):

| Method | Endpoint   | Body                                                      | Returns                                               |
| ------ | ---------- | --------------------------------------------------------- | ----------------------------------------------------- |
| POST   | `/upload`  | multipart `file` (`.md`, ≤5MB)                            | `{ "markdown": "..." }`                               |
| POST   | `/parse`   | `{ "markdown": "..." }`                                   | `{ "slides": [{ id, title, content, html, notes }] }` |
| POST   | `/render`  | `{ "markdown": "..." }`                                   | `{ "html": "..." }`                                   |
| POST   | `/enhance` | `{ slides, mode }` — mode: `improve`\|`expand`\|`notes`   | `{ slides }`                                          |
| POST   | `/export`  | `{ slides, format: "pdf"\|"html", theme, includeNotes? }` | file download                                         |

### Document Converter (`/api/documents/*`)

No slide concept anywhere in this contract — no `theme`, no `includeNotes`, no per-chunk
splitting. Input/output is the whole document. No AI enhancement (removed post-v1 —
`claude/specs/remove-document-converter-ai-enhancement.md`); manual editing via the textarea
is the only way to change content.

| Method | Endpoint  | Body                                                                            | Returns                                              |
| ------ | --------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| POST   | `/upload` | multipart `file` (`.md`, ≤5MB)                                                  | `{ "markdown": "..." }`                              |
| POST   | `/render` | `{ "markdown": "..." }`                                                         | `{ "html": "..." }` — full-document sanitized render |
| POST   | `/export` | `{ "markdown": "...", "format": "html"\|"docx"\|"pdf", "stylePreset": string }` | file download                                        |

## 5. Content Data Model

**Shared foundation:** raw Markdown text, in every app. There is no shared "slide" or
"section" intermediate type — that would be re-importing the old slide-shaped assumption into
a service, generalizing to `slides: [{ id, title, content, html, notes }]` via
`markdownParser.js` (splitting on `---`/headings) and `slideGenerator.js` (per-slide
sanitized rendering). Unchanged in shape from the old project.

**Document Converter** keeps the Markdown whole. Structure (headings, lists, emphasis, links)
comes from parsing the Markdown into a token stream (`marked`'s lexer already produces this)
and rendering it two ways: to sanitized HTML for preview/HTML export, and to a small
heading/paragraph/list AST for the Word export (Section 8). No chunking, no per-section IDs —
a heading in the Markdown becomes a heading in the output, that's the entire transformation.

This is a deliberate departure from the old repo's `export-formats.md`, which assumed
document-shaped exports were _derived from an existing slide deck_ (hence its `slides ->
sections` conversion step). That problem doesn't exist here — Document Converter has its own
Markdown input, independent of the Slide Deck app entirely. The reusable insight from that
spec (build document output from raw Markdown/AST, never from slide-fragmented HTML) still
applies; the specific conversion step doesn't.

## 6. Styling

One preset-registry mechanism (`server/shared/presets.js`), two preset sets:

- **Deck themes** (Slide Deck app) — `light` | `dark` | `gradient`, per-slide background and
  accent colour. Same 3 themes as the old project.
- **Document styles** (Document Converter app) — heading/body font, spacing, margins. No
  per-slide background concept; starts with at least 2 presets (e.g. "Formal Report",
  "Compact Outline").

v1 ships presets only. Free-form customisation (custom CSS, logo/branding) is out of scope
until presets have real usage to react to (carried over from the old project's `new-ideas.md`
reasoning) — when it lands, it should extend this one registry, not create a second system.

## 7. AI Enhancement

One `aiService.js`, provider-agnostic (`OPENAI_API_KEY`/`OPENAI_MODEL`/`OPENAI_BASE_URL`),
unchanged approach from the old project.

**Slide Deck only** — `improve`, `expand`, `notes`, the mode list supplied by the caller, not
hardcoded in the service. Checked per-request via `isAvailable()` — a missing key disables
enhancement without crashing the app.

Document Converter has no AI enhancement (removed post-v1 —
`claude/specs/remove-document-converter-ai-enhancement.md`; it shipped with `improve`/`expand`
in stage 4, per `claude/specs/document-converter.md`). `aiService.js` remains shared
infrastructure — Slide Deck is its only caller now, not a reason to fold it into
`server/apps/slideDeck/`.

## 8. Export

- **Slide Deck**: PDF (one slide per page, Puppeteer), interactive HTML slideshow
  (keyboard-navigable, deep-linkable, optional speaker-notes toggle). This is a fresh build
  guided by the old repo's `claude/specs/presenting.md`, not a port — that work was never
  merged to `main` there (pending manual QA when the project was archived).
- **Document Converter**: self-contained HTML (continuous scroll, no slideshow JS), Word
  (`.docx` via the `docx` package: headings/lists/bold/italic/links as native Word
  formatting, not a rendered snapshot), and a document-style PDF (Puppeteer, print CSS,
  multi-page flow — not one-slide-per-page).

Both apps' export endpoints are rate-limited (Section 9) since PDF rendering and AI calls are
the expensive operations.

## 9. Security Requirements

Unchanged from the old project — these held up well:

- Sanitize all Markdown-derived HTML server-side (`DOMPurify`) before it ever reaches the
  client or an export; never trust client-supplied HTML.
- `X-Powered-By` disabled; CORS restricted to the configured client origin.
- Rate limit Slide Deck's `enhance` and `export` endpoints, and Document Converter's `export`
  endpoint (it has no `enhance` endpoint — §7).
- File upload validated by extension and MIME type, size-capped at 5MB.
- No stack traces, file paths, or other internals in any API error response.

## 10. Error Handling Requirements

Unchanged: `ApiError` for client-safe errors, one central Express error handler per the
mounted app producing the standard `{ "error": "message" }` shape everywhere, full detail
logged server-side only.

## 11. Suggested Build Order

**Historical — v1 shipped 2026-08-11.** Kept as the build record; `claude/ROADMAP.md` governs
what comes next. Don't add new items here.

1. **Guardrails & scaffold** — `CLAUDE.md`, `claude/AGENTS.md`, ESLint/Prettier config, CI
   workflow skeleton, root `package.json` and dev scripts. No feature code yet.
2. **Shared core, test-first** — `server/shared/markdown.js`, `ApiError.js`, `aiService.js`,
   `presets.js`, each with tests written against the intended contract before the
   implementation. This is the one place test-first is worth the discipline — both apps build
   on these.
3. **Slide Deck app** — port `markdownParser.js`/`slideGenerator.js`, build the deck pipeline
   and `/api/slide-deck/*` routes against the contract in Section 4, client UI (input,
   preview, themes, enhance, presenter mode, export), with client tests from the start.
4. **Document Converter app** — build `/api/documents/*`, the Markdown-AST-driven renderer,
   the `docx` builder, style presets, client UI (input, preview, enhance, style picker,
   export), with client tests from the start.
5. **App flow & navigation rework** — reorder both apps' step flow (input → format →
   style+preview (read-only) → edit+export, AI enhance folded into the final step) and
   switch step navigation from local state to routes, so browser back/forward works within a
   session. Client-only; see `claude/specs/app-flow-rework.md`.
6. **Homepage** — thin navigation linking both apps.
7. **Hardening pass** — revisit Sections 9–10 across both apps together.
8. Connect git remote, verify CI green, write `claude/ROADMAP.md` for what comes after v1.

## 12. Acceptance Checklist

**Historical — v1 shipped 2026-08-11.** Kept as the build record; `claude/ROADMAP.md` governs
what comes next. Don't add new items here.

- [x] Both apps' step flow follows input → format → style+preview → edit+export, with
      route-based navigation (browser back/forward work within a session)
- [x] Homepage links to both apps
- [x] Slide Deck app reaches parity with the old project's core loop: paste/upload → choose
      format/notes → theme + read-only preview + presenter mode → edit, AI enhance
      (improve/expand/notes, revertible), and PDF/HTML export with optional speaker notes
- [x] Document Converter app: paste/upload → choose export format → style preset + read-only
      preview → edit, AI enhance (improve/expand, revertible), and export as HTML, Word, or
      PDF
- [x] Both apps share one `aiService.js`, one preset registry, one sanitize pipeline — no
      duplicated logic between `server/apps/*`
- [x] No stack traces or internal paths appear in any API error response, either app
- [x] Client tests exist and pass for both apps' core components
- [x] `npm test` and `npm run lint` pass from the root, covering server and client
- [x] CI is green on the new repo from the first pushed commit
