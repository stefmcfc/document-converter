# Markdown Converter

A small suite of Markdown-processing tools: a **Slide Deck Generator** (paste or upload
Markdown, preview as slides with themes, enhance with AI, present full-screen, export to PDF
or interactive HTML) and a **Document Converter** (keep the Markdown as one continuous
document, preview it, export as HTML, Word `.docx`, or a document-style PDF).

> Fresh start from [`ai-slide-deck-generator-specs`](https://github.com/stefmcfc/ai-slide-deck-generator-specs)
> — see `claude/PROJECT_PLAN.md` for the architecture that came out of that rethink.

## Quickstart

```bash
npm install
cd client && npm install && cd ..
cp server/.env.example server/.env   # add an AI provider key if you want enhancement
npm run dev
```

- Client: <http://localhost:5173> (Slide Deck Generator at `/slide-deck`, Document Converter
  at `/document-converter`)
- API: <http://localhost:3001/api/health>

If Puppeteer's Chromium download is blocked by npm's install-script policy, fetch it
manually: `npx puppeteer browsers install chrome`.

## Features (Slide Deck Generator)

- Step flow: paste/upload → choose format & notes preference → choose theme with a read-only
  preview (Present lives here) → edit, enhance, and export. Each step is its own URL, so
  browser back/forward and an in-app "← Back" link work within a session. The Continue button
  disables and reads "Processing…" while its render/parse call is in flight
  (`claude/specs/stages/15-edit-step-ux-polish.md`).
- Paste Markdown or upload a `.md` file (max 5 MB)
- Automatic slide splitting on `---` rules, falling back to `#`/`##` headings; code-fence
  aware
- Sanitized rendering (`marked` + `DOMPurify`) — never trusts client- or model-supplied HTML
- Live preview with 3 themes (light/dark/gradient)
- AI enhancement (improve / expand / speaker notes) via any OpenAI-compatible provider, with
  per-slide and revert-all
- Full-screen presenter mode: arrow keys/Space/click to navigate, `N` for speaker notes, Esc
  to exit
- Export as PDF (one slide per page) or a self-contained interactive HTML file
  (keyboard-navigable, `#n` deep links), both with optional speaker notes

## Features (Document Converter)

- Step flow: paste/upload → choose Document (Word/PDF) or HTML → choose style preset with a
  read-only preview → edit and export. Each step is its own URL, so browser back/forward and
  an in-app "← Back" link work within a session. Choosing "Document" defers the PDF-vs-Word
  choice to the download click in the final step — both share every style option
  (`claude/specs/document-converter-merge-docx-pdf-flow.md`), so nothing is lost by not
  picking earlier.
- Paste Markdown or upload a `.md` file (max 5 MB)
- The document stays whole — one continuous preview, no slide splitting
- Sanitized rendering through the same shared `marked` + `DOMPurify` pipeline, including GFM
  footnotes (`[^label]`) as working, back-linked references
- Four document style presets (`formal-report`, `compact-outline`, `manuscript`,
  `technical-manual`) driving line height and margins consistently across every export format
  (`claude/specs/style-panel-expansion.md`)
- Style options shared by every export format (`claude/specs/document-style-options-pdf-docx.md`;
  brought to HTML at parity by `claude/specs/html-dark-mode-theme.md` §2): a font choice (8
  presets incl. one monospace, one font for the whole document, previewed in its own typeface
  on the button — `claude/specs/style-panel-expansion.md`), a color palette (10 palettes,
  reusing the same colors as the app-chrome accent switcher below but selected independently), a
  heading style (plain/coloured/shaded/lined/shaded+lined), a code block style (palette-tinted or
  fixed grey), and a table style (palette-tinted, fixed black, or palette color on the header row
  only with black border/text). An optional page break before every top-level heading except the
  first stays PDF/Word-only — pagination has no meaning on screen.
- HTML-only background theme (`claude/specs/html-dark-mode-theme.md`): light (default), dark,
  sepia, system-auto (follows the reader's OS light/dark setting via `prefers-color-scheme`, no
  JS), or transparent (no page-background fill, for embedding). Dark theme resolves each color
  palette's own dark-surface tokens (contrast-verified against a fixed `#19181D` page
  background), not a generic invert. PDF/`.docx` have no background concept and are unaffected —
  they keep their existing white-page invariant.
- All style customization lives in a dismissible right-side drawer (closable via its × / a
  backdrop click / Escape), open by default (`claude/specs/style-step-sheet-layout.md`) — the
  preview gets the full step to itself. An earlier inline "classic" alternative behind a visible
  toggle was removed once the growing option count made it too cluttered to keep as a real
  choice (`claude/specs/stages/16-remove-classic-style-layout.md`). Every section (Document
  Style, Font, Palette, etc.) is independently collapsible, open by default
  (`claude/specs/style-panel-expansion.md`).
- Export as a self-contained HTML file, a native Word `.docx` (real headings, bold/italic
  runs, hyperlinks — not Markdown syntax pasted into Word), or a continuous multi-page PDF
- `.docx` scope (v1): headings, paragraphs, single-level lists, blockquotes, fenced code,
  and inline bold/italic/code/links; tables, images, and nested lists degrade to plain
  text rather than failing the export (HTML/PDF render them fully)
- The edit/export step's preview and Markdown textarea are split by a drag-resizable handle
  (mouse or Arrow Up/Down when focused); the download buttons stay pinned to the bottom of the
  viewport instead of scrolling out of view on a long document
  (`claude/specs/stages/15-edit-step-ux-polish.md`)

**AI data flow:** Slide Deck is the only app that calls an AI provider. When enhancement is
enabled there, slide content is sent to the AI provider configured in `server/.env` (OpenAI or
any OpenAI-compatible endpoint). Document Converter has no AI enhancement (removed —
`claude/specs/remove-document-converter-ai-enhancement.md`) and never leaves the server. For
both apps, everything else — file uploads, preview, themes/presets, and export — stays on the
server.

## Requirements

- Node.js ≥ 22 (the `test:server` script's glob CLI argument to `node --test` isn't reliably
  supported on Node 20)
- An API key for any OpenAI-compatible provider, only if you want Slide Deck's AI enhancement
  (recipes for Ollama, OpenRouter, Google AI Studio, and Groq are in `server/.env.example`)

## Configuration

Copy `server/.env.example` to `server/.env`:

| Variable          | Default                 | Purpose                                                                                                              |
| ----------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `OPENAI_API_KEY`  | —                       | Unset disables Slide Deck's AI enhancement                                                                           |
| `OPENAI_MODEL`    | `gpt-4o-mini`           | Model used for Slide Deck's enhancement                                                                              |
| `OPENAI_BASE_URL` | OpenAI's API            | Point at any OpenAI-compatible provider                                                                              |
| `PORT`            | `3001`                  | Express server port                                                                                                  |
| `CLIENT_ORIGIN`   | `http://localhost:5173` | Only browser origin allowed to call the API (CORS)                                                                   |
| `RATE_LIMIT_MAX`  | `20`                    | Max requests per IP/minute on Slide Deck's `/enhance`+`/export` and Document Converter's `/export` (tracked per app) |

Never commit `server/.env`.

## Scripts

| Command                | What it does                                     |
| ---------------------- | ------------------------------------------------ |
| `npm run dev`          | Server (nodemon, :3001) + client (Vite, :5173)   |
| `npm run dev:server`   | Server only                                      |
| `npm run dev:client`   | Client only                                      |
| `npm start`            | Server without reload                            |
| `npm test`             | Server (`node --test`) + client (`vitest`) tests |
| `npm run lint`         | ESLint across server and client                  |
| `npm run format`       | Prettier — rewrite files in place                |
| `npm run format:check` | Prettier — verify only (used in CI)              |

## API — Slide Deck (`/api/slide-deck/*`)

All routes return errors as `{ "error": "message" }`.

| Method | Endpoint   | Body                                                      | Returns                                               |
| ------ | ---------- | --------------------------------------------------------- | ----------------------------------------------------- |
| POST   | `/upload`  | multipart `file` (`.md`, ≤ 5 MB)                          | `{ "markdown": "..." }`                               |
| POST   | `/parse`   | `{ "markdown": "..." }`                                   | `{ "slides": [{ id, title, content, html, notes }] }` |
| POST   | `/render`  | `{ "markdown": "..." }`                                   | `{ "html": "..." }`                                   |
| POST   | `/enhance` | `{ slides, mode }` — mode: `improve`\|`expand`\|`notes`   | `{ slides }`                                          |
| POST   | `/export`  | `{ slides, format: "pdf"\|"html", theme, includeNotes? }` | file download                                         |

## API — Document Converter (`/api/documents/*`)

| Method | Endpoint  | Body                                                                                                                                                             | Returns                                         |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| POST   | `/upload` | multipart `file` (`.md`, ≤ 5 MB)                                                                                                                                 | `{ "markdown": "..." }`                         |
| POST   | `/render` | `{ "markdown": "..." }`                                                                                                                                          | `{ "html": "..." }` — whole document, sanitized |
| POST   | `/export` | `{ markdown, format: "html"\|"docx"\|"pdf", stylePreset, fontPreset, colorPalette, headingStyle, codeBlockStyle, tableStyle, pageBreakOnH1?, backgroundTheme? }` | file download                                   |

`stylePreset`: `formal-report`\|`compact-outline`\|`manuscript`\|`technical-manual` (always
required). `fontPreset` (`system-sans`\|`classic-serif`\|`modern-serif`\|`humanist-sans`\|
`monospace`\|`literary-serif`\|`rounded-sans`\|`compact-sans`), `colorPalette` (`default`\|
`teal`\|`blue`\|`purple`\|`pink`\|`red`\|`orange`\|`amber`\|`green`\|`grey`), `headingStyle`
(`plain`\|`coloured`\|`shaded`\|`lined`\|`shaded-lined`), `codeBlockStyle` (`palette`\|`grey`),
and `tableStyle` (`palette`\|`black`\|`palette-header`) are **required for every format**
(`claude/specs/html-dark-mode-theme.md` §2 brought `format: "html"` to parity with `docx`/`pdf`'s
existing styling options — see `claude/specs/document-style-options-pdf-docx.md`,
`claude/specs/style-step-sheet-layout.md` for `shaded-lined`,
`claude/specs/stages/13-code-table-neutral-styles.md` for `codeBlockStyle`/`tableStyle`, and
`claude/specs/style-panel-expansion.md` for `manuscript`/`technical-manual`, the four extra
fonts, and `palette-header`). `pageBreakOnH1` (boolean) is required only when `format` is
`"docx"` or `"pdf"` — pagination has no meaning on screen. `backgroundTheme`
(`light`\|`dark`\|`sepia`\|`system-auto`\|`transparent`) is required only when `format` is
`"html"` — PDF/`.docx` have no background concept (`claude/specs/html-dark-mode-theme.md` §4).
The `document-palette` registry also carries dark-surface tokens (`accentDark`/`accentSoftDark`/
`softText`/`softTextDark`) resolved automatically by `backgroundTheme`, ignored entirely by
`docx`/`pdf`.

Plus `GET /api/health` → `{ "status": "ok", "enhancementAvailable": boolean }`.

## Project Structure

See `claude/PROJECT_PLAN.md` Section 3 for the full layout and the reasoning behind it (one
server/client with module boundaries per app, not separate deployables).

## Testing

```bash
npm test
```

Backend: `node --test`, 121 tests — slide parser/generator, both export pipelines (real PDF
generation via Puppeteer, `.docx` verified by unzipping and reading the Word XML), the
Markdown→AST extraction, shared AI service (mocked provider, covering JSON-mode retry and
error mapping — Slide Deck only, see below), preset registry, request validation, rate
limiting, and both apps' full APIs over real HTTP.

Frontend: Vitest + React Testing Library, 90 tests across every component in both apps —
including Presenter Mode's keyboard navigation, Slide Deck's enhance/revert flow, and
route-based step navigation (`MemoryRouter`) for the browser back/forward and
empty-state-redirect behavior in both apps.

## Contributing

See `claude/AGENTS.md` for working rules and `claude/PROJECT_PLAN.md` for architecture and
build order. Conventional Commits; `feature/<name>`/`fix/<name>` branches merged to `main`
with `--no-ff`.

## Troubleshooting

See `RUNBOOK.md`.
