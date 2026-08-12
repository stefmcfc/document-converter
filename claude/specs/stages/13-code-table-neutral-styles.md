# Stage 13 — Code block & table neutral style options

**Status:** ✅ Done. Built on `feature/code-table-neutral-styles`.

**Mini stage:** spec folded into this stage doc rather than a separate `claude/specs/*.md`
file, per the same size class as "Shaded + Lined" (`style-step-sheet-layout.md` §5) — two
small enum toggles reusing existing infrastructure, not a new mechanism.

## Summary

Two new PDF/Word-only toggles, each choosing between today's palette-driven look and a fixed
neutral look:

- **Code blocks**: `codeBlockStyle` — `"palette"` (today's `accentSoft` background,
  unchanged default) or `"grey"` (fixed light grey, the pre-palette original color).
- **Tables**: `tableStyle` — `"palette"` (today's accent border/header/text, unchanged
  default) or `"black"` (border/text black, header background a fixed light grey — see
  Decision below).

Both apply only when `outputType` is `"document"` (PDF/Word), same gating as the four existing
print-style fields (`document-style-options-pdf-docx.md` §5).

## Decision: what "black" means for tables

The ask specifically named "fonts and borders," not header background. Read literally, that
would leave the header background tied to the palette even in "black" mode — border/text
black, header still tinted. Went the other way instead: **"black" decouples the whole table
from the palette**, including the header background (set to a fixed light grey, matching the
"grey" code-block option for visual consistency between the two neutral toggles). A
black-bordered, black-text table with a colored header would read as a half-applied setting;
a fully neutral table doesn't. Flag this at the check-in — cheap to flip back to the literal
reading if it's wrong.

## Scope

In scope: the two toggles, server (CSS + docx), client (selectors, state, preview).

Out of scope (consistent with existing precedent):

- `.docx` table styling — still N/A. Tables already degrade to flattened plain-text
  paragraphs in `.docx` (`document-style-options-pdf-docx.md` §2.3); `tableStyle` therefore
  only reaches PDF/HTML, exactly like `headingStyle`'s table-adjacent scope note.
- `.docx` code block styling — **is** in scope; `codeParagraph`'s shading already exists and
  is a simple conditional swap (see below).
- Inline `code` spans — untouched either way, no background today, none added.
- `format: "html"` — untouched, still Part 2.

## Data model

Two new plain enum fields, same pattern as `headingStyle` (not preset sets):

```js
const CODE_BLOCK_STYLES = ['palette', 'grey'];
const TABLE_STYLES = ['palette', 'black'];
```

Defaults: `codeBlockStyle: 'palette'`, `tableStyle: 'palette'` — reproduces today's look
exactly for anyone who doesn't touch the new controls (same "unopted default unchanged"
principle used throughout this feature set).

Fixed neutral colors (not palette-derived, same value regardless of `colorPalette`):

- Code block grey background: `#f5f5f5` (the original pre-palette hardcoded value).
- Table black border/text: `#1a1a1a` (matches body text color, not pure `#000000` — consistent
  with how the rest of the document's "black" text is already `#1a1a1a`, not true black).
- Table neutral header background: `#f5f5f5` (same grey as the code-block option).

## Server changes

`server/apps/documentConverter/exportService.js`:

- Export `CODE_BLOCK_STYLES`, `TABLE_STYLES` (for `routes.js` validation, alongside
  `HEADING_STYLES`).
- `resolvePrintStyle` passes `codeBlockStyle`/`tableStyle` straight through (no preset lookup
  needed — they're not palette-derived).
- `renderPrintDocument`'s CSS:
  - `pre { background: ${codeBlockStyle === 'grey' ? '#f5f5f5' : 'var(--doc-accent-soft)'}; }`
  - `th, td` border/color and `th` background become conditional the same way when
    `tableStyle === 'black'`, using `#1a1a1a`/`#f5f5f5` instead of the `--doc-accent*`
    variables.

`server/apps/documentConverter/docxBuilder.js`:

- `codeParagraph(node, spacing, accentSoft, codeBlockStyle)` — shading fill becomes
  `codeBlockStyle === 'grey' ? 'F5F5F5' : stripHash(accentSoft)`.
- No table change (out of scope, see above).

`server/apps/documentConverter/routes.js`:

- `codeBlockStyle`/`tableStyle` added to `exportSchema` and to `PRINT_STYLE_FIELDS` (the list
  `superRefine` requires when `format` is `"docx"`/`"pdf"`).

## Client changes

- New `CodeBlockStyleSelector.jsx` / `TableStyleSelector.jsx` — same card-radiogroup pattern
  as `HeadingStyleSelector.jsx` (2 options each, label + short description).
- `StyleOptionsPanel.jsx` — two new sections, headers **"Code Block"** and **"Table Style"**,
  placed after "Palette" and before "Header Styling" (groups the three palette-consuming
  toggles together: Palette → Code Block → Table Style → Header Styling → Page Breaks).
- `DocumentConverterApp.jsx` — `codeBlockStyle`/`tableStyle` state (default `'palette'`
  each), threaded through `StyleStep`/`EditExportStep`/`handleExport` like the existing four.
- `DocumentPreview.jsx` — `data-code-block-style`/`data-table-style` attributes.
- `client/src/index.css` — `[data-code-block-style='grey']` overrides `pre` background;
  `[data-table-style='black']` overrides `th`/`td` border/color and `th` background — same
  `:not([data-output-type='html'])`-scoped, higher-specificity-override pattern already used
  for `data-heading-style`.

## Acceptance criteria (EARS)

1. THE style panel SHALL offer "Code Block" (Palette/Grey) and "Table Style" (Palette/Black)
   sections, shown only when `outputType` is `"document"`. [A]
2. WHERE `codeBlockStyle` is `"palette"` (default), PDF/`.docx` code blocks SHALL render
   exactly as they do today (`accentSoft` background). [A]
3. WHERE `codeBlockStyle` is `"grey"`, PDF/`.docx` code blocks SHALL render with a fixed
   `#f5f5f5` background regardless of `colorPalette`. [A]
4. WHERE `tableStyle` is `"palette"` (default), PDF tables SHALL render exactly as they do
   today. [A]
5. WHERE `tableStyle` is `"black"`, PDF tables SHALL render with `#1a1a1a` borders/text and a
   `#f5f5f5` header background, regardless of `colorPalette`. [A]
6. `.docx` tables SHALL be unaffected by `tableStyle` (still flattened plain text). [A]
7. `format: "html"` SHALL be unaffected by either field. [A]
8. Defaults (`"palette"`/`"palette"`) SHALL reproduce today's output exactly. [A]

## Build order

1. Server: constants + `resolvePrintStyle` → `renderPrintDocument` CSS → `docxBuilder.js`
   code-block conditional → `routes.js` schema, tests alongside.
2. Client: two selectors → `StyleOptionsPanel.jsx` → `DocumentConverterApp.jsx` state →
   `DocumentPreview.jsx` attributes → `index.css`, tests alongside.
3. Manual pass + stage doc "Delivered" update.

## Delivered (2026-08-12)

Everything above, as specced, no deviations — including the "Decision" section's reading
(tables in "black" mode fully decouple from the palette, header background included).

- Server: `CODE_BLOCK_STYLES`/`TABLE_STYLES` exported from `exportService.js`;
  `resolvePrintStyle` passes both straight through (no preset lookup, they're not
  palette-derived); `renderPrintDocument` computes `codeBlockBackground`/`tableColor`/
  `tableHeaderBackground` once in JS and interpolates them, rather than branching in CSS.
  `docxBuilder.js`'s `codeParagraph` takes a 4th `codeBlockStyle` param. `routes.js`'s
  `exportSchema`/`PRINT_STYLE_FIELDS` grew both fields, required exactly when `format` is
  `"docx"`/`"pdf"`, same pattern as the existing four.
- Client: `CodeBlockStyleSelector.jsx`/`TableStyleSelector.jsx` (2-option card radiogroups,
  mirroring `HeadingStyleSelector.jsx`), two new `StyleOptionsPanel.jsx` sections ("Code
  Block", "Table Style") between Palette and Header Styling, state in
  `DocumentConverterApp.jsx` (default `'palette'`/`'palette'`), `data-code-block-style`/
  `data-table-style` attributes on `DocumentPreview.jsx`, and `index.css` overrides scoped the
  same way as the existing `data-heading-style` rules (higher-specificity attribute selectors
  beating the palette-driven rules, not replacing them).
- 16 new/updated tests: 5 server (`exportService.test.js` ×5 covering EARS 1-5,
  `docxBuilder.test.js` +1 for the grey code-block shading, `api.test.js` +1 validation case)
  and 11 client (`CodeBlockStyleSelector.test.jsx`/`TableStyleSelector.test.jsx` ×3 each,
  `StyleOptionsPanel.test.jsx`/`StyleStep.test.jsx`/`DocumentPreview.test.jsx`/
  `EditExportStep.test.jsx`/`DocumentConverterApp.test.jsx` fixture updates). Caught and fixed
  a test-authoring bug along the way: `/palette/i` as an accessible-name matcher was ambiguous
  because the _other_ option's own description text ("...regardless of palette") also
  contains the word "palette" — anchored to `/^palette/i` to disambiguate. `npm test`: 155
  server (was 148) + 138 client (was 132), all green; `npm run lint` clean.
- Manual verification: direct `exportPdf()` call (not a full browser session, per the session's
  time budget) with `colorPalette: 'red'`, `codeBlockStyle: 'grey'`, `tableStyle: 'black'` —
  read the generated PDF back and confirmed the table renders black-bordered/black-text with a
  grey header and the code block renders grey, both fully independent of the red palette,
  while (implicitly, `headingStyle: 'plain'`) nothing else on the page shows any red either,
  confirming the two new toggles don't leak into anything they shouldn't.

Not done, tracked as follow-up: a full Puppeteer/real-browser pass through the actual UI
(client selectors clicked live, not just unit-tested) — reasonable given the session's time
constraint, but worth doing before this ships alongside the other unmerged branches.
