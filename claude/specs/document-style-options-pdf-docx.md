# Document style options — Part 1: PDF & Word (spec)

Formatting styles are being split by output family: this spec covers **PDF and `.docx`**
only. HTML export keeps its exact current behavior (today's single `document-style` preset:
font/line-height/margin) until a Part 2 spec designs HTML's own options — HTML export may end
up with a different set of controls entirely (e.g. it's a natural place for a future light/dark
mode, which PDF/Word deliberately do **not** get here — see §1). Nothing in this spec changes
`format: "html"` output, request shape, or code path.

## 1. Motivation & ground rules

Today `document-style` (`formal-report` / `compact-outline`) bundles heading font, body font,
line-height, and margin into two fixed combinations, shared by all three export formats. This
pass gives PDF/Word users independent control over color, heading treatment, font, and
pagination, per the following fixed rules:

- **Page background is always white**, for both PDF and `.docx`, regardless of any other
  choice below. This is a hard invariant, not a default — no option in this spec (including
  "shaded" headings, §4) tints the page itself, only bounded regions within it. `.docx` needs
  no code for this (Word documents have no page-background concept); PDF's `renderPrintDocument`
  (§3) hardcodes it.
- **Colour palettes** reuse the same ten named palettes already defined for the app chrome
  (`claude/specs/accent-palette-switcher.md` §2) — same names, same hex pairs — as an
  independent, separately-selected value. This is _not_ wired to the user's current UI accent
  selection (`--ui-accent*` / `localStorage`); picking "Teal" for a document has no relationship
  to the app chrome's palette switcher, same way Slide Deck's per-deck themes are already
  independent of it (`accent-palette-switcher.md` §4).
- **A document gets one font**, applied to both headings and body — not independent
  heading/body fonts. Code blocks always render in the fixed monospace font, never a preset
  choice.

## 2. Data model

Three additions to `server/shared/presets.js`'s registry (`definePresetSet`/`getPreset`/
`listPresets` — no changes to that module itself), plus two plain validated fields. All five are
new inputs to the PDF/`.docx` pipeline only; `document-style` itself is **not** modified — see
the rationale in §2.3.

### 2.1 `document-font` (new preset set)

```js
presets.definePresetSet('document-font', {
  'system-sans': { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  'classic-serif': { fontFamily: 'Georgia, "Times New Roman", serif' },
  'modern-serif': { fontFamily: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  'humanist-sans': { fontFamily: 'Calibri, Candara, "Segoe UI", Optima, sans-serif' },
});
```

Default: `system-sans`. Registered in `server/apps/documentConverter/exportService.js`, same
place `document-style` is registered today.

### 2.2 `document-palette` (new preset set)

Reproduces `accent-palette-switcher.md` §2's originally-authored table verbatim — **not** the
client runtime `palettes.js` table, whose `default.accentSoft` was later overwritten from
`#EFF6FF` to `#F5F6FA` to double as the app's page-background gray (`accent-palette-switcher.md`,
"Follow-up" section). That override is specific to the UI-chrome job; a document's "light version
of the palette" needs the genuine pale tint of the hue, same as the other nine palettes already
have, so `default` here keeps its original blue tint rather than inheriting the chrome's gray.

```js
presets.definePresetSet('document-palette', {
  default: { accent: '#2563EB', accentSoft: '#EFF6FF' },
  teal: { accent: '#0F7A82', accentSoft: '#D2FAF7' },
  blue: { accent: '#2653EB', accentSoft: '#DCE7FD' },
  purple: { accent: '#8B2FD1', accentSoft: '#F1E5FC' },
  pink: { accent: '#D6266E', accentSoft: '#FCE4F1' },
  red: { accent: '#DC2626', accentSoft: '#FCE1DE' },
  orange: { accent: '#BE490A', accentSoft: '#FDEAD1' },
  amber: { accent: '#966C09', accentSoft: '#FDF3C6' },
  green: { accent: '#177D42', accentSoft: '#DBF6E3' },
  grey: { accent: '#4B5563', accentSoft: '#ECEDF0' },
});
```

Default: `default`. Applies to (§4/§5 give the concrete mapping):

- Headings — exact effect gated by `headingStyle` (§2.4).
- Block code (fenced code, `pre`) background — `accentSoft`. Inline `code` spans are
  unaffected (no background today; out of scope here, same as always — code styling in general
  is a placeholder pending the syntax-highlighting ROADMAP item).
- Links, including footnote reference/backlink links — `accent` text color, underlined. No
  footnote-specific selector is needed: footnote refs/backlinks are ordinary `<a>` elements in
  the rendered HTML, so a plain `a { color; text-decoration }` rule already covers them.
- Tables (**PDF only** — see §2.3 scope note) — `accent` borders, `accentSoft` header-row
  background, `accent` text color throughout (header and body cells alike).

### 2.3 Scope note: `document-style` is untouched, and `.docx` tables don't participate

Two deliberate non-changes, both worth flagging explicitly since they narrow what "decompose
into axes" means in practice:

- `document-style` (`formal-report`/`compact-outline`) keeps its current four fields
  (`headingFont`, `bodyFont`, `lineHeight`, `margin`) **unchanged**, because `format: "html"`
  still reads `headingFont`/`bodyFont` from it and that path isn't touched by this spec. For
  PDF/`.docx`, the pipeline built here reads `lineHeight`/`margin` from `document-style` same as
  today (that axis genuinely is shared across all three formats), but ignores its
  `headingFont`/`bodyFont` fields entirely, sourcing font from the new `document-font` preset
  instead. HTML's font behavior is fully unaffected either way.
- `.docx` doesn't render real Word tables at all yet — Markdown tables already degrade to
  flattened plain-text paragraphs (`markdownAst.js`'s `tableParagraphs`, a deliberate stage-4
  scope cut, tracked as `claude/ROADMAP.md`'s "`.docx` table/image/nested-list support"). This
  spec's table styling (border/header/text colour) therefore only reaches the PDF/HTML render —
  it has no `.docx` counterpart until that ROADMAP item is picked up. Not a regression, just a
  ceiling this spec doesn't raise.

### 2.4 `headingStyle` (new plain field, not a preset set)

> **Post-Part-1 note:** a 5th value, `shaded-lined` (combining §2.4's `shaded` and `lined`
> effects), was added by `claude/specs/style-step-sheet-layout.md` §5. The table below is
> otherwise historical (what stages 9–10 shipped) — see that spec for the current full enum.

One of four fixed values — a small closed set of visual treatments, not a bundle of named
sub-properties, so a direct enum fits better than a preset set:

| Value      | Effect (uses `document-palette`'s `accent`/`accentSoft`)                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `plain`    | **Default.** No color, background, or border — identical to today's heading rendering.                                                                                                                 |
| `coloured` | Heading text color → `accent`. No background or border.                                                                                                                                                |
| `shaded`   | Heading text color → `accent`; background → `accentSoft`, filling the full content width (excluding page margins — headings are already 100%-width block elements, so no extra layout work is needed). |
| `lined`    | Heading text color → `accent`; a bottom border in `accent`, filling the full content width, same width rule as `shaded`.                                                                               |

Default: `plain`. Applies uniformly to whichever heading levels appear (not just `h1`) — the
Markdown source decides heading levels, this option decides how all of them look.

### 2.5 `pageBreakOnH1` (new plain field, not a preset set)

Boolean, default `false`. When `true`, every `h1` **except the document's first** starts a new
page. The first `h1` is deliberately exempt — breaking before it would just produce a blank
leading page, which is never useful.

## 3. PDF rendering

New `renderPrintDocument(markdown, styleOptions)` in
`server/apps/documentConverter/exportService.js`, used **only** by `exportPdf` — `format: "html"`
keeps calling the existing, unmodified `renderDocumentDocument(markdown, stylePreset)`. Splitting
these avoids entangling this spec's PDF-only options with HTML's current behavior or its future
Part 2 redesign.

`styleOptions = { stylePreset, fontPreset, colorPalette, headingStyle, pageBreakOnH1 }`. The
generated `<style>` block:

- `body { background: #ffffff; }` — hardcoded, not token-driven (§1's invariant).
- `--doc-font` (single custom property, from `document-font`) drives both heading and body
  `font-family`; `pre`/`code` keep the existing hardcoded monospace stack, untouched.
- `--doc-accent` / `--doc-accent-soft` (from `document-palette`) — named distinctly from the
  app chrome's `--ui-accent*` and Slide Deck's `--accent`, following the precedent set in
  `accent-palette-switcher.md` §3 (unrelated concepts that happen to share a word get distinct
  custom-property names, rather than leaning on cascade scoping to keep them apart).
- `h1`–`h6` rules gated by `headingStyle` per §2.4's table.
- `a { color: var(--doc-accent); text-decoration: underline; }`.
- `pre { background: var(--doc-accent-soft); }` (color/other `pre` properties unchanged).
- `table`/`th`/`td` border and background rules per §2.2's table mapping.
- `h1:not(:first-of-type) { break-before: page; }`, only emitted when `pageBreakOnH1` is true.
  `:not(:first-of-type)` matches every `h1` after the first among its siblings regardless of
  what sits between them, which is exactly "every `h1` except the document's first" (§2.5)
  without tracking index in the renderer.
- `lineHeight`/`margin` (from `document-style`) and the `@page`/print-flow rules are otherwise
  unchanged from `renderDocumentDocument`.

`exportPdf` calls `renderPrintDocument` instead of `renderDocumentDocument`; nothing else about
its Puppeteer flow (`emulateMediaType('print')`, no `preferCSSPageSize`, `printBackground: true`)
changes.

## 4. `.docx` builder changes

`server/apps/documentConverter/docxBuilder.js`'s `buildDocx(nodes, options)` takes the same
`styleOptions` shape as §3 (renamed from today's single `preset` parameter) instead of just the
`document-style` preset object:

- **Font**: `headingFont`/`bodyFont` locals both resolve to `firstFontFamily(fontPreset.fontFamily)`
  — one value, used everywhere `bodyFont`/`headingFont` are referenced today. `MONOSPACE_FONT`
  is unchanged.
- **Links**: `runsToChildren`'s `ExternalHyperlink` branch stops using Word's built-in
  `style: 'Hyperlink'` (which pulls color from the document theme, not something this builder
  controls per-export) and instead sets the run's `color`/`underline` explicitly from
  `document-palette.accent`, matching PDF's `a` rule.
- **Headings**: `headingParagraph` gains `headingStyle`-driven properties on top of its existing
  `HeadingLevel`/`spacing`:
  - `plain` — unchanged.
  - `coloured` — `TextRun.color` set to `accent` (hex, no `#`) for every run in the heading.
  - `shaded` — same color, plus `Paragraph.shading: { fill: accentSoftHex }`.
  - `lined` — same color, plus `Paragraph.border: { bottom: { style: BorderStyle.SINGLE, color: accentHex, size: <thin> } }`.
- **Page break on H1**: while building heading nodes, track whether an `h1` has already been
  emitted; when `pageBreakOnH1` is true and this is a subsequent `h1`, set
  `Paragraph.pageBreakBefore: true` (`docx`'s native page-break property — no manual page-break
  run needed).
- **Code blocks**: `codeParagraph`'s single `Paragraph` (one per fenced block, one `TextRun`
  per source line per today's design) gains `shading: { fill: accentSoftHex }`, matching PDF's
  `pre` background — the one palette effect from §2.2 that _is_ fully representable in `.docx`,
  unlike tables below.
- **Tables**: no change — per §2.3, `.docx` tables are already flattened to plain paragraphs
  upstream in `markdownAst.js`, so there's no table-shaped node here to style.
- **Footnotes**: bounded by what the AST already represents (`claude/specs/document-converter.md`
  §2) — this spec doesn't add footnote-specific AST nodes, so `.docx` footnote styling only
  reaches whatever already flows through as an ordinary link/paragraph run today.

`exportDocx(markdown, styleOptions)` passes the resolved tokens from all three preset sets
(`document-style` for `lineHeight`/`margin`, `document-font`, `document-palette`) plus
`headingStyle`/`pageBreakOnH1` straight through to `buildDocx`.

## 5. API contract

`POST /api/documents/export` body grows four fields, required only when `format` is `"docx"` or
`"pdf"` (via `zod`'s `.superRefine`, since `format: "html"` doesn't use them and forcing clients
to send meaningless values for it would be worse than making them conditional):

| Field           | Type                                                 | Required when            |
| --------------- | ---------------------------------------------------- | ------------------------ |
| `markdown`      | `string`                                             | always (unchanged)       |
| `format`        | `"html"` \| `"docx"` \| `"pdf"`                      | always (unchanged)       |
| `stylePreset`   | one of `presets.listPresets('document-style')`       | always (unchanged)       |
| `fontPreset`    | one of `presets.listPresets('document-font')`        | `format` is `docx`/`pdf` |
| `colorPalette`  | one of `presets.listPresets('document-palette')`     | `format` is `docx`/`pdf` |
| `headingStyle`  | `"plain"` \| `"coloured"` \| `"shaded"` \| `"lined"` | `format` is `docx`/`pdf` |
| `pageBreakOnH1` | `boolean`                                            | `format` is `docx`/`pdf` |

Invalid/missing values produce the standard 400 `{ error }` shape, same pattern as today's
`stylePreset` validation.

## 6. Client UI

- `StyleStep.jsx` conditionally renders four new controls **only when the format chosen in the
  previous step is `docx` or `pdf`** — when it's `html`, the step looks exactly as it does today
  (just `StylePresetSelector` + preview). This is the concrete client-side expression of "one set
  of options for PDF/Word, a separate (later) one for HTML."
  - `FontPresetSelector.jsx` — radiogroup, same interaction pattern as `StylePresetSelector.jsx`
    (`role="radio"`/`aria-checked`), options mirroring §2.1's four presets with a display label
    each (e.g. "System Sans", "Classic Serif", "Modern Serif", "Humanist Sans").
  - `ColorPaletteSelector.jsx` — radiogroup of the ten `document-palette` entries, swatch +
    name, mirroring §2.2's table (ids/hex duplicated client-side to match the server registration,
    same pattern `StylePresetSelector.jsx` already documents in its own header comment).
  - `HeadingStyleSelector.jsx` — radiogroup of the four §2.4 values with short descriptions.
  - A plain checkbox for `pageBreakOnH1`, labelled roughly "Start a new page at each top-level
    heading."
- `DocumentConverterApp.jsx` gains `fontPreset`/`colorPalette`/`headingStyle`/`pageBreakOnH1`
  state (defaults: `system-sans` / `default` / `plain` / `false` — chosen so the unmodified
  defaults reproduce today's plain look, same "default must look like before this feature
  existed" principle as `accent-palette-switcher.md` EARS 3), threaded through to `StyleStep`,
  `EditExportStep`, and `exportDocument()`.
- `DocumentPreview.jsx` takes a `format` prop plus the four new values, rendering them as
  `data-*` attributes (`data-format`, `data-font-preset`, `data-color-palette`,
  `data-heading-style`, `data-page-break-h1`) alongside today's `data-style-preset`.
- `index.css`'s new `.document-preview` rules are scoped to
  `.document-preview:not([data-format='html'])`, mirroring §3's PDF-only CSS (`--doc-accent`/
  `--doc-accent-soft`/`--doc-font` custom properties, per-`headingStyle` rules, table/`pre`/`a`
  rules) so the preview stays visually consistent with the PDF a user is about to download,
  without affecting the untouched `format: "html"` preview. `data-page-break-h1='true'` adds a
  faint dashed rule above non-first `h1`s in the preview, since a scrolling panel can't show real
  pagination — a lightweight visual cue that a break will happen there on export.

## 7. Out of scope

- Everything HTML-export-shaped — `format: "html"` output, request validation, and rendering
  code are entirely unchanged; its own options are a future Part 2 spec.
- Real `.docx` tables — unaffected by this spec (§2.3); still the existing ROADMAP item.
- Inline `code` span backgrounds, and any syntax highlighting — unaffected; both are the
  existing ROADMAP item.
- Free-form custom colors/fonts (a color picker or arbitrary font name instead of the fixed
  ten/four) — presets only, per `PROJECT_PLAN.md` §6's existing "presets only until presets have
  real usage to react to" stance.
- Applying `document-palette`/`headingStyle` to Slide Deck in any way — untouched, independent
  app.
- A page-background color option of any kind — deliberately excluded by §1's invariant, not
  deferred.

## 8. Security & error handling

No new surface: all five new values are validated against fixed enums/preset-registry lookups
(`zod`, same `ApiError`/central-handler shape as every other endpoint) before reaching the
renderer, so there's no new place for unsanitized input to reach `docx`/Puppeteer output. No
change to upload validation, rate limiting, or the Markdown→HTML sanitize pipeline.

## 9. Acceptance criteria (EARS)

Verification: **[A]** automated (`node:test`/Vitest), **[M]** manual.

### Data model & validation

1. THE server SHALL expose `document-font` (≥4 entries) and `document-palette` (exactly 10
   entries, matching `accent-palette-switcher.md` §2's hex values) via `presets.listPresets`. [A]
2. IF `format` is `"docx"` or `"pdf"` and any of `fontPreset`/`colorPalette`/`headingStyle`/
   `pageBreakOnH1` is missing or invalid, THEN `/export` SHALL respond 400 with the standard
   `{ error }` shape. [A]
3. WHEN `format` is `"html"`, THE server SHALL NOT require `fontPreset`/`colorPalette`/
   `headingStyle`/`pageBreakOnH1`, and SHALL produce byte-for-byte the same output as before
   this spec for the same `markdown`/`stylePreset`. [A]

### PDF

4. WHEN a PDF is exported, THE page background SHALL be white regardless of the chosen
   `colorPalette` or `headingStyle`. [M]
5. WHEN `headingStyle` is `coloured`/`shaded`/`lined`, THE rendered headings SHALL show the
   selected palette's `accent`/`accentSoft` colors per §2.4's table; `plain` SHALL render
   identically to today's unstyled heading. [M]
6. WHEN `pageBreakOnH1` is true, THE PDF SHALL start a new page at every `h1` except the first;
   WHEN false, no forced breaks SHALL occur beyond natural pagination. [M]
7. Links (including footnote references/backlinks) SHALL render in the selected palette's
   `accent` color, underlined. [M]
8. Fenced code blocks SHALL render with the selected palette's `accentSoft` background; tables
   SHALL render with `accent` borders, `accentSoft` header background, and `accent` text
   throughout. [M]
9. WHERE `colorPalette` is `default`, `headingStyle` is `plain`, and `pageBreakOnH1` is `false`,
   THE PDF SHALL render identically to how it did before this spec, for the same
   `markdown`/`stylePreset`/`fontPreset`. [A/M]

### `.docx`

10. WHEN `headingStyle` is `coloured`/`shaded`/`lined`, THE generated `.docx` XML SHALL show the
    corresponding run color / paragraph shading / paragraph border, per §4. [A — reading the
    generated `.docx` XML in a test]
11. WHEN `pageBreakOnH1` is true, every `h1` paragraph in the `.docx` except the first SHALL
    have `pageBreakBefore` set. [A]
12. Hyperlink runs in the `.docx` SHALL carry the selected palette's `accent` color and an
    underline, not Word's default theme-driven hyperlink style. [A]
13. A Markdown table exported as `.docx` SHALL still degrade to flattened plain-text paragraphs
    (§2.3) — this spec SHALL NOT throw or change that existing behavior. [A]

### Client

14. WHEN the chosen format (Step 2) is `docx` or `pdf`, THE style step SHALL show font, color
    palette, heading style, and page-break controls in addition to the existing style-preset
    picker. [M]
15. WHEN the chosen format is `html`, THE style step SHALL show only today's existing
    style-preset picker — no new controls. [M]
16. THE live preview SHALL visually reflect the currently selected font/palette/heading-style/
    page-break choices when the format is `docx`/`pdf`, and SHALL be unaffected by them when the
    format is `html`. [M]
17. Default values for all four new controls SHALL reproduce today's plain, uncolored heading
    look with no forced page breaks. [A]

## 10. Build order

1. Server: register `document-font`/`document-palette` preset sets → `renderPrintDocument`
   (PDF-only HTML/CSS generator, §3) → `docxBuilder.js`/`markdownAst.js`-adjacent changes (§4,
   note `markdownAst.js` itself is untouched — only `docxBuilder.js`'s consumption of tokens
   changes) → `exportService.js` wiring (`exportPdf`/`exportDocx`) → `routes.js`'s conditional
   `zod` schema, all with tests alongside (docx XML assertions for §9's `.docx` criteria,
   snapshot/string assertions for `renderPrintDocument`'s CSS).
2. Client: `FontPresetSelector.jsx` → `ColorPaletteSelector.jsx` → `HeadingStyleSelector.jsx` →
   `StyleStep.jsx`'s conditional rendering → `DocumentPreview.jsx`'s new `data-*` attributes +
   `index.css` rules → `DocumentConverterApp.jsx` state wiring → `api.js`, client tests
   alongside each component.
3. Manual pass: all 10 palettes × 4 heading styles × 4 fonts is too large to eyeball
   exhaustively — spot-check a representative subset (e.g. each heading style once, each palette
   once, page-break on a multi-`h1` fixture) across both PDF and `.docx`, plus confirm `format:
"html"` is pixel-identical to before this spec. Update `README.md` for the new `/export`
   fields, tick this item once done in `claude/ROADMAP.md` if it's added there as a tracked
   candidate first.
