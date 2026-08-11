# Document Converter app (spec)

Stage 4 of `claude/PROJECT_PLAN.md` §11. Builds the second app: Markdown kept as one
continuous document (no slide/chunk concept), previewed, optionally AI-enhanced, styled via a
document preset, and exported as HTML, Word (`.docx`), or a document-style PDF. Contract,
data model, and styling approach are already decided in `PROJECT_PLAN.md` §§4–8; this spec
fills in the concrete shape needed to build it, and is the reference for tests and review.

> **Post-v1 note:** §5, §6's AI-enhancement wording, and §10's "AI enhancement" acceptance
> criteria describe this app as built in stage 4. AI enhancement was later removed —
> `claude/specs/remove-document-converter-ai-enhancement.md` — so those sections are now
> historical (what stage 4 shipped), not the current contract. `PROJECT_PLAN.md` §4/§7/§9
> reflect current state.

## 1. Scope

In scope: `/api/documents/*` routes, the Markdown→AST extraction feeding the `.docx` builder,
a `document-style` preset set (≥2 presets) registered through the existing
`server/shared/presets.js`, and client UI (input, preview, style picker, enhance, export)
mirroring the Slide Deck app's step flow minus anything slide-shaped.

Out of scope (v1, consistent with `PROJECT_PLAN.md` §1's Out of Scope list):

- Images, tables, and nested lists in the `.docx` export — the AST builder (§3) supports
  headings, paragraphs, single-level ordered/unordered lists, blockquotes, fenced code blocks,
  and inline emphasis/links/code only. HTML/PDF export render full `marked` output regardless
  (they're HTML, not AST-built), so this limitation is `.docx`-only.
- Free-form style customization (custom CSS, fonts, margins) — presets only, per §6.
- Linking the Document Converter app from `Home.jsx` — that's stage 6 (Homepage) per the
  build order; this app is reachable by direct URL (`/document-converter`) until then, same as
  how Slide Deck shipped before it had a homepage link.
- A `notes` enhancement mode — there's no presenter to write notes for.

## 2. Rendering pipeline

Two outputs from the same Markdown, per `PROJECT_PLAN.md` §5:

1. **Sanitized HTML** (preview, HTML export) — reuses `server/shared/markdown.js`'s existing
   `render()` unchanged. No new server-side rendering code needed for this path.
2. **A small AST** (`.docx` export only) — built from `marked.lexer(markdown)`'s token stream
   in a new `server/apps/documentConverter/markdownAst.js`, walking top-level tokens into a
   flat list of `{ type, ...fields }` nodes:
   - `{ type: 'heading', level: 1-6, text, runs }` — `runs` is inline-formatted spans (see
     below), `text` is the plain-text fallback.
   - `{ type: 'paragraph', runs }`
   - `{ type: 'list', ordered: boolean, items: runs[][] }` — one flat `runs` array per item,
     single level (a nested list's inner items are flattened into the parent item's text,
     not represented as a sub-list — acceptable loss for v1 per the Out of Scope note above).
   - `{ type: 'blockquote', runs }`
   - `{ type: 'code', text, lang }` — rendered as a monospace paragraph, not syntax-highlighted.
   - `runs` is `{ text, bold?, italic?, code?, href? }[]` — inline emphasis/links flattened
     from `marked`'s inline token tree. Unrecognized inline tokens fall back to their plain
     text with no formatting, so the builder never throws on unexpected input.

## 3. `.docx` builder

New `server/apps/documentConverter/docxBuilder.js`, using the already-installed `docx`
package. Maps AST nodes from §2 to `docx` primitives:

- `heading` → `Paragraph` with `HeadingLevel.HEADING_{level}`, font from the selected preset's
  `headingFont`.
- `paragraph`/`blockquote`/`list item` → `Paragraph` of `TextRun`s built from `runs` (bold →
  `bold: true`, italic → `italics: true`, code → monospace font override, `href` → `docx`'s
  `ExternalHyperlink`), spacing from the preset's `lineHeight`, font from `bodyFont`.
  Blockquotes get a left indent; nothing else distinguishes them.
- `list` → sequential `Paragraph`s with `bullet`/`numbering` config per the `docx` API,
  restarting numbering only at the start of each contiguous list run.
- `code` → a `Paragraph` of monospace `TextRun`s, one per source line, no highlighting.
- Document-level `sections[0].properties.page.margin` set from the preset's `margin` (inches
  → twips: `margin * 1440`).

## 4. Style presets

New preset set registered via the existing `server/shared/presets.js` (`definePresetSet` /
`getPreset` / `listPresets` — no changes to that module), defined where the document
`exportService.js` lives, mirroring how `deck-theme` is registered in
`server/apps/slideDeck/exportService.js`:

```js
presets.definePresetSet('document-style', {
  'formal-report': {
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: 'Georgia, "Times New Roman", serif',
    lineHeight: 1.6,
    margin: 1, // inches
  },
  'compact-outline': {
    headingFont: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    bodyFont: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    lineHeight: 1.3,
    margin: 0.5,
  },
});
```

Both HTML and PDF export read the same tokens as CSS custom properties
(`--heading-font`/`--body-font`/`--line-height`/`--margin`), same pattern as deck themes'
`--bg`/`--fg`/`--accent`. `.docx` export reads them directly (§3). Exactly 2 presets ships v1;
adding a third later is additive, not a contract change.

## 5. AI enhancement

Reuses `server/shared/aiService.js` unchanged — no new server-side AI code. The document has
no natural per-item id like slides do, so the route wraps the whole document as a single
`items` entry (`[{ id: 1, content: markdown }]`), calls `aiService.enhance()` with
`field: 'content'`, and reads back `results[0].content` (falling back to the original markdown
if the model returned nothing usable — same "one bad item never fails the rest" contract
`aiService.enhance()` already provides, degenerate case of a batch size of 1).

Modes: `improve`, `expand` only (`MODES` array in the new route file, mirroring slide-deck's
`MODE_INSTRUCTIONS` pattern but document-shaped instructions — operate on the whole document's
structure, not a per-slide list).

## 6. API contract

Per `PROJECT_PLAN.md` §4, mounted at `/api/documents` in `server/app.js` (new
`documentConverterRoutes` alongside the existing `slideDeckRoutes` line) with `zod` schemas via
the existing `parseBody` helper, matching the slide-deck route's conventions exactly (same
`multer` upload config/`ACCEPTED_MIME_TYPES`/5 MB limit, same `expensiveLimiter` shape on
`/enhance` and `/export`):

| Method | Endpoint   | Body                                                                            | Returns                                              |
| ------ | ---------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| POST   | `/upload`  | multipart `file` (`.md`, ≤5MB)                                                  | `{ "markdown": "..." }`                              |
| POST   | `/render`  | `{ "markdown": "..." }`                                                         | `{ "html": "..." }` — full-document sanitized render |
| POST   | `/enhance` | `{ "markdown": "...", "mode": "improve"\|"expand" }`                            | `{ "markdown": "..." }`                              |
| POST   | `/export`  | `{ "markdown": "...", "format": "html"\|"docx"\|"pdf", "stylePreset": string }` | file download                                        |

Validation: `stylePreset` must be one of `presets.listPresets('document-style')` (400
otherwise, mirroring how slide-deck validates `theme` against `exportService.THEMES`).

## 7. Export formats

- **HTML** — self-contained document, continuous scroll, no slideshow JS (unlike Slide Deck's
  interactive export). Structurally: `renderDocumentDocument(markdown, stylePreset)` in the
  new `server/apps/documentConverter/exportService.js`, analogous to slide-deck's
  `renderDeckDocument()` — sanitized `render()` output wrapped in a `<style>` block driven by
  the preset's CSS custom properties, print media query for the PDF path.
- **`.docx`** — via §3's builder, streamed as
  `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
- **PDF** — Puppeteer renders the same HTML document from the bullet above through print CSS,
  multi-page flow (unlike Slide Deck's one-page-per-slide `preferCSSPageSize`). The
  browser-lifecycle code (`getBrowser()`/idle shutdown) is shared with slide-deck's
  `exportService.js` via `server/shared/puppeteerBrowser.js` — extracted in the stage 7
  hardening pass, one browser instance for both apps rather than one each.

## 8. Client UI

New `client/src/apps/documentConverter/`, mirroring `apps/slideDeck/`'s file shape:

- `DocumentConverterApp.jsx` — step state machine (`input` → `preview` → `enhance` →
  `export`), same shape as `SlideDeckApp.jsx` minus `theme`/`presentFromId` state (no
  presenter mode, no deck theme — style preset lives in the `export` step instead, since
  unlike deck themes it has no live-preview requirement per §4).
- `DocumentPreview.jsx` — renders the whole document's sanitized `html` in one scrollable
  panel (no slide nav, no per-slide tabs).
- `StylePresetSelector.jsx` — radiogroup of preset names, same interaction pattern as
  `ThemeSelector.jsx` (`role="radio"`/`aria-checked`), rendered on the `export` step.
- `ExportStep.jsx` — format radiogroup (`html`/`docx`/`pdf`) plus `StylePresetSelector`,
  otherwise structurally identical to slide-deck's `ExportStep.jsx` (busy/error state, blob
  download).
- `api.js` — same shape as slide-deck's, pointed at `/api/documents`.
- Reuses `shared/MarkdownInput.jsx` as-is (already generic per its own code comment) and
  `shared/EnhanceControls.jsx` with `modes = [{value: 'improve', ...}, {value: 'expand', ...}]`
  (no `notes` entry).
- New route in `main.jsx`: `<Route path="/document-converter/*" element={<DocumentConverterApp />} />`.
- Styling: extends the existing `client/src/index.css` (`.panel`, buttons, forms, etc. are
  already generic/shared) rather than a document-specific stylesheet — only the style-preset
  radiogroup needs new rules, added to `index.css` next to `.theme-selector`'s.

## 9. Security & error handling

Unchanged from `PROJECT_PLAN.md` §§9–10 / `claude/AGENTS.md`: sanitize server-side before
HTML ever reaches the client, `ApiError` + central handler for the `{ error }` shape, no stack
traces in responses, rate limiting on `/enhance` and `/export`, upload validated by
extension+MIME+size. No new security surface — same shared `markdown.js`/`ApiError.js`/
`validate.js` as slide-deck, no new dependencies with install scripts (`docx` has none).

## 10. Acceptance criteria (EARS)

Verification: **[A]** automated (`node:test`/Vitest), **[M]** manual.

### Rendering & AST

1. WHEN `/api/documents/render` receives Markdown, THE server SHALL return sanitized HTML via
   the existing shared `render()`, with no slide/section splitting applied. [A]
2. WHEN Markdown containing headings, paragraphs, single-level lists, blockquotes, fenced code,
   and inline bold/italic/code/links is exported as `.docx`, THE output SHALL contain one Word
   paragraph/heading per corresponding AST node, with bold/italic/link formatting preserved as
   native Word runs (not literal Markdown syntax characters). [A — via reading the generated
   `.docx` XML in a test]
3. WHERE Markdown contains a table, an image, or a nested list, THE `.docx` builder SHALL NOT
   throw — unsupported structure SHALL degrade to its flattened/plain-text form per §2, never
   an export failure. [A]

### Style presets

4. THE server SHALL expose at least 2 `document-style` presets via
   `presets.listPresets('document-style')`. [A]
5. IF `stylePreset` is present in an `/export` request and is not a registered preset id, THEN
   THE server SHALL respond 400 with the standard `{ error }` shape. [A]
6. WHEN the same document is exported as `.docx`, HTML, and PDF with the same `stylePreset`,
   THE heading/body font and margin SHALL be visually consistent across all three (same preset
   tokens applied, per §4/§7). [M]

### AI enhancement

7. WHEN `/api/documents/enhance` is called with `mode: "improve"` or `"expand"` and enhancement
   is available, THE server SHALL return `{ markdown }` reflecting the model's rewrite of the
   whole document. [A]
8. IF `mode` is any value other than `"improve"`/`"expand"` (e.g. `"notes"`), THEN THE server
   SHALL respond 400 with the standard `{ error }` shape. [A]
9. IF the AI provider is unavailable (`aiService.isAvailable()` false), THEN
   `/api/documents/enhance` SHALL respond 503 with the standard `{ error }` shape, matching
   slide-deck's existing behaviour. [A]
10. WHEN enhancement fails or returns unusable output, THE original markdown SHALL be
    unchanged in the response (never partially overwritten). [A]

### Export

11. WHEN `format: "html"` is requested, THE response SHALL be a single self-contained HTML
    file (no external requests) reflecting the selected style preset. [A]
12. WHEN `format: "docx"` is requested, THE response SHALL have Content-Type
    `application/vnd.openxmlformats-officedocument.wordprocessingml.document` and be a valid,
    openable `.docx` file. [A — file signature/structure check] [M — opens in Word/LibreOffice]
13. WHEN `format: "pdf"` is requested, THE response SHALL be a valid multi-page PDF (not
    one-page-per-heading), reflecting the selected style preset's margins. [A — page count via
    an existing Markdown fixture long enough to force pagination]
14. `/enhance` and `/export` SHALL be subject to the same per-IP rate limit as slide-deck's
    equivalent endpoints. [A]

### Client

15. WHEN the user pastes/uploads Markdown and continues, THE preview step SHALL render the
    whole document in one scrollable panel — no slide tabs, no per-chunk navigation. [M]
16. WHEN the user selects improve/expand on the enhance step, THE document SHALL update and
    offer a revert, mirroring slide-deck's revert UX (single document, not per-slide). [M]
17. THE export step SHALL offer exactly 3 formats (HTML/DOCX/PDF) and a style-preset choice,
    and SHALL disable the download control while a request is in flight. [M]
18. WHERE enhancement is unavailable, THE enhance step SHALL show the same "unavailable"
    notice pattern as slide-deck, not a broken/hanging control. [M]

## 11. Build order

1. Server: `markdownAst.js` (test-first — this is a shared-core-adjacent contract worth
   nailing before the builder depends on it, per `claude/AGENTS.md`'s testing rules) →
   `docxBuilder.js` → `document-style` preset registration → `exportService.js` (HTML/PDF/docx)
   → `routes.js` wired into `app.js`, all with tests alongside.
2. Client: `api.js` → `DocumentPreview.jsx` → `StylePresetSelector.jsx` → `ExportStep.jsx` →
   `DocumentConverterApp.jsx` wiring the step flow → route in `main.jsx`, client tests
   alongside each component per `claude/AGENTS.md`.
3. Manual pass: all 2 presets × 3 export formats, `README.md`/`RUNBOOK.md` updates for the new
   endpoints/scripts, tick `PROJECT_PLAN.md` §12's Document Converter checklist item.
