# Document Converter: merge the Word/PDF flow (spec)

Amends the step order set by `claude/specs/app-flow-rework.md` §3 and builds on the fact that
`claude/specs/document-style-options-pdf-docx.md` (stages 9–10) already treats `docx` and `pdf`
as one group everywhere except the format choice itself.

## 1. Motivation

Since stage 9, Word and PDF share every style control (font, palette, heading style, page
break) and the live preview never visually distinguished them — `DocumentPreview`'s CSS is
scoped `:not([data-format='html'])`, which was already only ever checking "is this html or
not," never "is this docx or pdf." The only place they still diverge is the flow itself:

- Step 2 (`FormatStep.jsx`) forces a 3-way choice — PDF vs Word vs HTML — before the user has
  seen a single style option, so picking wrong means a round trip via "← Change format/style."
- Step 4 (`EditExportStep.jsx`) has one download button, locked to whatever was picked at step 2.

Since nothing between steps 2 and 4 actually depends on which of the two print formats was
picked, deferring that choice to the download click itself removes a decision that doesn't
need to be made early, without changing anything about how the document is styled.

## 2. Scope

In scope: the Document Converter app's client-side step flow only — how the user gets from
"paste Markdown" to "download a file," and when the PDF-vs-Word choice happens within that.

Out of scope:

- **The `/api/documents/export` contract.** `format` stays exactly the 3-value enum
  (`"html"`\|`"docx"`\|`"pdf"`) it is today, validated exactly as it is today. This spec is
  entirely about when and how the client decides which value to send, not what the server
  accepts — the server has no concept of "flow" to begin with.
- HTML's own style options — still Part 2 of `document-style-options-pdf-docx.md`, untouched.
- The classic/sheet layout toggle (`claude/specs/style-step-sheet-layout.md`) — orthogonal,
  already shipped, unaffected by this.
- Slide Deck — independent app, independent format concept (theme + `includeNotes`, no
  PDF/HTML/Word grouping question there).

## 3. New step 2: "Choose an output" (renamed from `FormatStep.jsx`)

Two choices instead of three:

| Value      | Label    | Description                                                         |
| ---------- | -------- | ------------------------------------------------------------------- |
| `document` | Document | "Word or PDF — choose the exact file when you download"             |
| `html`     | HTML     | "Single self-contained file, opens in any browser" (unchanged copy) |

`FormatStep.jsx` → `OutputStep.jsx`, same radiogroup pattern (`role="radiogroup"`, now
`aria-label="Document output"`), same back/continue button shape. Route segment renamed
`/document-converter/format` → `/document-converter/output` — a deliberate small URL change
(not yet released, no bookmarks to preserve), picked because "format" reads oddly for a
document-vs-HTML choice once "format" no longer means the same thing here as it does in the
`/api/documents/export` request body.

## 4. State model

`DocumentConverterApp.jsx`:

- `format` state (`'pdf'`\|`'docx'`\|`'html'`) → `outputType` state (`'document'`\|`'html'`),
  default `'document'` (replaces today's default `'pdf'` — `'document'` is the bucket that
  contains it).
- **No state at all tracks which concrete print format will be downloaded.** Today's
  `handleExport()` (no args, reads `format` from state) becomes `handleExport(concreteFormat)`
  — the two download buttons in step 4 (§6) pass `'pdf'`/`'docx'` directly at the moment of
  the click, never stored. This removes a whole class of "state disagrees with the file that's
  about to download" bug by construction — there's no intermediate state to drift.
- `exportDocument(markdown, format, stylePreset, printStyleOptions)` in `api.js` is
  **unchanged** — it already takes the concrete format as a per-call argument, never read it
  from anywhere else. `handleExport` just forwards its new parameter straight through.

## 5. Step 3: `StyleStep.jsx` (minimal change)

- `showPrintOptions = format === 'docx' || format === 'pdf'` →
  `showPrintOptions = outputType === 'document'`. That's the entire logic change — everything
  downstream of `showPrintOptions` (`StyleOptionsPanel`, `StyleLayoutToggle`, `StyleSheet`) is
  already format-agnostic and needs no changes.
- `DocumentPreview`'s `format` prop → `outputType` prop, `data-format` attribute →
  `data-output-type`, values `'document'`\|`'html'` instead of `'pdf'`\|`'docx'`\|`'html'`.
  `client/src/index.css`'s `:not([data-format='html'])` selectors become
  `:not([data-output-type='html'])` — a mechanical rename, not a logic change, since those
  selectors never keyed off `'docx'` vs `'pdf'` differently in the first place.

## 6. Step 4: `EditExportStep.jsx`

- `outputType === 'document'`: **two buttons**, "Download PDF" and "Download Word", each
  calling `onExport('pdf')` / `onExport('docx')` respectively. Both buttons disable while
  either is in flight (one shared `exportingFormat: null | 'pdf' | 'docx' | 'html'` state) —
  prevents overlapping export requests, same protection today's single button gets for free by
  only existing once.
- `outputType === 'html'`: unchanged — one "Download HTML" button.
- `format-style-summary` copy: `outputType === 'document'` shows "Exporting as **Document**
  (PDF or Word) · **{style preset label}**" (no concrete format yet, because none is chosen
  yet); `outputType === 'html'` keeps today's "Exporting as **HTML** · **{style preset
  label}**".
- Back-link copy: "← Change format/style" → "← Change output/style".
- The preview here (already shown on this step today) keeps using
  `data-output-type="document"` for the whole time `outputType === 'document'` — since Word
  and PDF are visually identical in the preview already (§1), there's nothing to switch when
  the user hovers between the two download buttons.

## 7. What does not change

- `server/apps/documentConverter/*` — nothing. `format` is a per-request field with no notion
  of a client-side "flow" grouping it belongs to.
- `server/apps/documentConverter/routes.js`'s `exportSchema` — nothing; still validates
  `format` as `"html"`\|`"docx"`\|`"pdf"` and the four print-style fields as required exactly
  when `format` is `"docx"`/`"pdf"`.
- `StyleOptionsPanel.jsx`, `StyleLayoutToggle.jsx`, `StyleSheet.jsx`,
  `styleLayoutPreference.js`, `FontPresetSelector.jsx`, `ColorPaletteSelector.jsx`,
  `HeadingStyleSelector.jsx` — none of these know about `format`/`outputType` today and none
  need to.
- `.docx`/PDF export pipelines (`exportService.js`, `docxBuilder.js`) — unaffected; they're
  invoked per-request with a concrete `format` exactly as today.

## 8. Acceptance criteria (EARS)

Verification: **[A]** automated (Vitest), **[M]** manual.

1. THE output step SHALL offer exactly two choices, "Document" and "HTML". [A]
2. WHERE `outputType` is `"document"`, THE style step SHALL show the same font/palette/
   heading-style/page-break controls it shows today for `format: "docx"`/`"pdf"`, unchanged in
   content or gating logic. [A]
3. WHERE `outputType` is `"html"`, THE style step SHALL show only the style-preset picker,
   unchanged from today's `format: "html"` behavior. [A]
4. WHERE `outputType` is `"document"`, THE edit+export step SHALL offer two independent
   download buttons, "Download PDF" and "Download Word", each downloading the correct file for
   its own format with no prior format re-selection. [A/M]
5. WHERE `outputType` is `"html"`, THE edit+export step SHALL offer exactly one "Download
   HTML" button, unchanged from today. [A/M]
6. WHILE one document-format download is in flight, THE other document-format button (and
   itself) SHALL be disabled, preventing overlapping export requests. [A]
7. THE `/api/documents/export` request/response contract SHALL be unchanged — same 3-value
   `format` enum, same conditional print-style-field validation — verified by the existing
   server test suite passing unmodified. [A]
8. THE live preview on both the style step and the edit+export step SHALL continue to show
   PDF/Word-style CSS (palette/heading-style/etc.) whenever `outputType` is `"document"`,
   regardless of which concrete format is eventually downloaded. [M]
9. Browser back/forward and the in-app "← Back"/"← Change output/style" links SHALL continue
   to work through the renamed `/document-converter/output` route, per
   `claude/specs/app-flow-rework.md`'s existing navigation guarantees. [M]

## 9. Build order

Small enough for one stage, client-only:

1. `DocumentConverterApp.jsx` — `format` → `outputType` state, `handleExport(concreteFormat)`,
   route path rename.
2. `FormatStep.jsx` → `OutputStep.jsx` — two-choice content, copy.
3. `StyleStep.jsx` / `DocumentPreview.jsx` — prop/attribute rename, `showPrintOptions` logic
   change; `client/src/index.css` selector rename (mechanical).
4. `EditExportStep.jsx` — two-button UI, summary copy, back-link copy.
5. Tests alongside each file above (existing test files renamed/updated to match); no server
   test changes expected (§7/EARS 7 — confirm by running the existing suite unmodified).
6. Manual pass: both document-format downloads through the real UI, confirm the HTML path is
   pixel-for-pixel unaffected, confirm back/forward through the renamed route.
