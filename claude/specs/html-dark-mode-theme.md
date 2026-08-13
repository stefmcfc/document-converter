# HTML export — dark mode & background theme (spec)

Part 2a of the HTML-output styling work flagged (but deliberately deferred) by
`document-style-options-pdf-docx.md` §1: "HTML export keeps its exact current behavior... until
a Part 2 spec designs HTML's own options." Source requirements:
`claude/specs/htmlConversion/html-styling-options-spec.md` (superseded by this doc and its three
siblings — see that doc's history in git; content has been absorbed and the file removed) and its
companion `claude/specs/all-palettes-light-dark.html` mockup (moved here, unchanged).

Staging note: this is Stage A of four (`claude/specs/stages/17-html-dark-mode-theme.md`,
`19-html-output-structure.md`, `20-html-reader-polish.md`, `21-html-interactive-extras.md` —
stage 18 sits between this series and stage 19, but is a separate, non-HTML-specific piece of
work; see `claude/specs/stages/README.md`), confirmed with
the user 2026-08-13. Order: dark mode/theme (this doc) → output structure
(`html-output-structure.md`) → reader polish (`html-reader-polish.md`) → interactive extras
(`html-interactive-extras.md`, ships last since it was explicitly optional/nice-to-have in the
source doc). Syntax highlighting (source doc's "New" item 11) was cut from all four passes at the
same check-in — it duplicates the existing `ROADMAP.md` "Syntax highlighting for fenced code
blocks" candidate and pulls in a new dependency; left exactly as-is on `ROADMAP.md`, not picked up
here.

## 1. Motivation & scope correction

The source doc's "Modifying existing customisation (HTML only)" section (items 2–5) assumes
`format: "html"` already renders `document-palette`/`headingStyle`/`codeBlockStyle`/`tableStyle`
the way PDF does, and just needs dark-surface token variants added on top. **That assumption is
wrong as of this doc's writing.** `format: "html"` calls `renderDocumentDocument(markdown,
stylePreset)` (`exportService.js`), a separate, older template that only reads `document-style`'s
`headingFont`/`bodyFont`/`lineHeight`/`margin` and hardcodes every color (`#1a1a1a` body text,
`#f5f5f5` code background, `#f3f4f6` table header, `#cccccc` borders, no link color, headings
never colored). `resolvePrintStyle`/`renderPrintDocument` — the palette/heading-style/code-block/
table-style-aware renderer — is used **only** by `exportPdf`; `exportSchema`'s six print-style
fields (`fontPreset`, `colorPalette`, `headingStyle`, `pageBreakOnH1`, `codeBlockStyle`,
`tableStyle`) are all `.optional()` and required only when `format` is `docx`/`pdf`
(`routes.js`'s `PRINT_STYLE_FIELDS` / `superRefine`).

So this stage does two things, not one:

1. **Prerequisite — bring HTML to light-mode parity with PDF** (§2): route `format: "html"`
   through the same accent/code-block/table/heading-style resolution PDF already has, instead of
   its own hardcoded template.
2. **Add the dark-mode layer on top** (§3–§5): extend the palette schema with dark-surface tokens,
   add a `backgroundTheme` control, and resolve to the dark tokens when active.

Both are HTML-only. PDF's white-page-background invariant (`document-style-options-pdf-docx.md`
§1) is untouched — nothing here changes `renderPrintDocument`, `exportPdf`, or `.docx`.

## 2. Prerequisite: HTML light-mode parity with PDF

- `format: "html"` gains the same five fields PDF/`.docx` already require: `fontPreset`,
  `colorPalette`, `headingStyle`, `codeBlockStyle`, `tableStyle`. **`pageBreakOnH1` stays
  PDF/`.docx`-only** — it's a pagination concept with no meaning for a scrolling HTML document.
- `exportService.js` gains `renderStandaloneHtmlDocument(markdown, styleOptions)` (name chosen to
  leave room for `html-output-structure.md`'s later fragment mode — see that spec), replacing
  `renderDocumentDocument` as what `/export`'s `format: 'html'` branch calls.
  `renderDocumentDocument` itself is deleted once nothing references it (or folded into the new
  function — implementation's call, no behavior difference either way).
- The new renderer reuses `resolvePrintStyle`'s token resolution and `headingStyleCss` verbatim
  (both already renderer-agnostic — `resolvePrintStyle` takes raw ids and returns tokens,
  `headingStyleCss` takes a token and returns a CSS string; neither is PDF-specific despite living
  in the same file today) plus the same code-block/table lookup pattern
  (`TABLE_BORDER_TEXT_COLOR`/`TABLE_HEADER_BACKGROUND`/`NEUTRAL_GREY` from `renderPrintDocument`),
  producing the same kind of `<style>` block PDF gets, minus the `@page`/`pageBreakOnH1` rules,
  plus `max-width`/centering for on-screen reading (kept from today's `renderDocumentDocument`,
  since a scrolling browser tab still wants a readable line length, unlike a print page).
- `routes.js`: `PRINT_STYLE_FIELDS` becomes `PRESET_STYLE_FIELDS = ['fontPreset', 'colorPalette',
'headingStyle', 'codeBlockStyle', 'tableStyle']` (always required, all formats) plus a separate
  `pageBreakOnH1` required only for `docx`/`pdf`.

### 2.1 Open question: this changes HTML's default appearance

Today's hardcoded HTML colors don't correspond to any single PDF preset value (no rule combination
of default `document-palette` + `plain`/`palette`/`palette` reproduces `#f5f5f5` code bg + `#cccccc`
borders — they're just old hand-picked values, never designed against the palette system). Routing
HTML through the shared resolver at default settings (`colorPalette: 'default'`, `codeBlockStyle:
'palette'`, `tableStyle: 'palette'`, `headingStyle: 'plain'`) will visibly change HTML's default
export: code blocks go grey → pale blue (`accentSoft` `#EFF6FF`), table borders/text go
grey/black → blue (`accent` `#2563EB`), links go from unstyled browser-default to explicit
underlined blue. Headings stay unchanged (`plain` has no color).

**Recommendation:** accept the change. These become more principled defaults (a "Palette" setting
actually uses the palette), and today's HTML colors were never a deliberate design choice to
preserve — unlike PDF, where every value in `document-style-options-pdf-docx.md` was chosen on
purpose. Flagging for review rather than deciding unilaterally, since it's a visible before/after
diff a reviewer should see coming.

## 3. Data model: palette dark-surface tokens

Extends the **shared** `document-palette` registry (`exportService.js`) — the only preset set
docx/pdf/html all read — with four new fields per entry, reproducing
`claude/specs/all-palettes-light-dark.html`'s computed, contrast-verified values (≥4.8:1 against
their background) verbatim:

```js
presets.definePresetSet('document-palette', {
  default: {
    accent: '#2563EB',
    accentSoft: '#EFF6FF', // existing, light surface
    accentDark: '#5082EF',
    accentSoftDark: '#1A2F5B', // new, dark surface
    softText: '#3366D6',
    softTextDark: '#839DD5', // new, code-block text (light / dark)
  },
  teal: {
    accent: '#0F7A82',
    accentSoft: '#D2FAF7',
    accentDark: '#12949E',
    accentSoftDark: '#1A565B',
    softText: '#1B747B',
    softTextDark: '#8CD1D6',
  },
  blue: {
    accent: '#2653EB',
    accentSoft: '#DCE7FD',
    accentDark: '#5E7FF0',
    accentSoftDark: '#1A295B',
    softText: '#3358D6',
    softTextDark: '#8396D5',
  },
  purple: {
    accent: '#8B2FD1',
    accentSoft: '#F1E5FC',
    accentDark: '#AB69DE',
    accentSoftDark: '#3F1A5B',
    softText: '#8A40C1',
    softTextDark: '#AF8BCB',
  },
  pink: {
    accent: '#D6266E',
    accentSoft: '#FCE4F1',
    accentDark: '#E0528C',
    accentSoftDark: '#5B1A35',
    softText: '#B53368',
    softTextDark: '#D08BA7',
  },
  red: {
    accent: '#DC2626',
    accentSoft: '#FCE1DE',
    accentDark: '#E45656',
    accentSoftDark: '#5B1A1A',
    softText: '#B73131',
    softTextDark: '#D18C8C',
  },
  orange: {
    accent: '#BE490A',
    accentSoft: '#FDEAD1',
    accentDark: '#E6580C',
    accentSoftDark: '#5B311A',
    softText: '#A74C1B',
    softTextDark: '#D99F7F',
  },
  amber: {
    accent: '#966C09',
    accentSoft: '#FDF3C6',
    accentDark: '#AD7D0A',
    accentSoftDark: '#5B481A',
    softText: '#856417',
    softTextDark: '#D8BD7E',
  },
  green: {
    accent: '#177D42',
    accentSoft: '#DBF6E3',
    accentDark: '#1C9951',
    accentSoftDark: '#1A5B36',
    softText: '#227746',
    softTextDark: '#9AD5B3',
  },
  grey: {
    accent: '#4B5563',
    accentSoft: '#ECEDF0',
    accentDark: '#6888B6',
    accentSoftDark: '#2C3849',
    softText: '#516887',
    softTextDark: '#98A7BB',
  },
});

export const DARK_SURFACE_BG = '#19181D'; // fixed page background, all palettes
export const TABLE_HEADER_TEXT_LIGHT = '#1F2933'; // unchanged from today's #1a1a1a-ish ink
export const TABLE_HEADER_TEXT_DARK = '#F3F1F6';
```

- **`accentDark`/`accentSoftDark`** replace `accent`/`accentSoft` everywhere §2's resolver uses
  them (headings, links, code-block background, table borders/background), only when
  `backgroundTheme` resolves to a dark surface (§4).
- **`softText`/`softTextDark`** are genuinely new — HTML-only, first used here. PDF/`.docx`'s
  `codeBlockStyle: 'palette'` only ever tinted the code-block _background_; this adds an explicit
  _text_ color for that same case (light or dark), matching the mockup's code-sample rendering.
  PDF/`.docx` are unaffected (`document-style-options-pdf-docx.md`'s "docx and pdf should simply
  ignore the new fields and render unchanged" — §"Modifying (all doc types)" item 1, same
  invariant applies here).
- Table header text flips from a fixed ink to a **theme-dependent fixed ink**
  (`TABLE_HEADER_TEXT_LIGHT`/`_DARK`) rather than staying black on a near-black background —
  not hue-tinted either way, matching the existing "Palette header" rule that header text is
  always a fixed neutral (`style-panel-expansion.md` §2).
- `ColorPaletteSelector.jsx` gains the same four fields per entry (client-side duplicate of the
  server registry, same pattern the component's header comment already documents for
  `accent`/`accentSoft`) — used only for building the live preview's CSS custom properties, not
  shown as separate swatches; the ten palette _identities_ are unchanged.

### 3.1 Open question: `codeBlockStyle: 'grey'` and `tableStyle: 'black'`/`'palette-header'` have no dark equivalent

The source doc's dark-token table only covers the `Palette` code-block option and doesn't address
`Grey`, and only covers `palette-header`'s tinted half, not `black`/`palette-header`'s fixed
`#1a1a1a` border/text. Both are **fixed, palette-independent neutrals chosen for a white page**
(`NEUTRAL_GREY = '#f5f5f5'`, `NEUTRAL_BLACK = '#1a1a1a'`, `exportService.js`) — unchanged, they'd
render as a near-invisible dark-grey block or near-black-on-near-black border/text against
`DARK_SURFACE_BG` (`#19181D`). This is a gap in the source doc, not an intentional omission —
proposing dark counterparts, pending confirmation:

```js
const NEUTRAL_GREY_DARK = '#2A2930'; // proposal: a dark-surface-appropriate neutral panel tone
const NEUTRAL_INK_DARK = '#E8E6EA'; // proposal: near-white ink to pair with it / with 'black' rules
```

Exact hex not verified against WCAG contrast the way the palette-driven values were (§3's numbers
came pre-computed from the user; these are a reasonable placeholder) — pin down at implementation
time or swap before building if the user has preferred values.

### 3.2 Body text color when `backgroundTheme` is dark

Today's fixed body text color, `#1a1a1a`, is unreadable on `DARK_SURFACE_BG`. No dark body-ink
token is given in the source doc; reusing `TABLE_HEADER_TEXT_DARK`'s value (`#F3F1F6`) as the
general dark-theme body ink is the obvious inference (both are "light ink for the dark surface"),
named separately (`BODY_INK_DARK`) for clarity rather than cross-referencing a table-specific
constant from body CSS.

## 4. `backgroundTheme` (new plain field, not a preset set)

Same shape as `headingStyle` (`document-style-options-pdf-docx.md` §2.4) — a small closed set of
visual treatments, not a bundle of named sub-properties:

| Value         | Effect                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `light`       | **Default.** `body { background: #ffffff; color: #1F2933; }`, light tokens (`accent`/`accentSoft`/`softText`) — today's behavior once §2's parity lands.                                                                                                                                                                                  |
| `dark`        | `body { background: var(--doc-dark-surface-bg); color: var(--body-ink-dark); }`, dark tokens (`accentDark`/`accentSoftDark`/`softTextDark`), dark-neutral fallbacks (§3.1) for `grey`/`black`/`palette-header`.                                                                                                                           |
| `sepia`       | Proposal (no hex given in source doc): `background: #F4ECD8; color: #3B2F1E;`, light-family accent tokens (accent/accentSoft unchanged) — flagged for review, not a computed/verified value like §3's.                                                                                                                                    |
| `system-auto` | **Not a fixed palette** — emits both light and dark custom-property sets plus a `@media (prefers-color-scheme: dark)` block that swaps them (see §5's activation-strategy note). No sepia option under `system-auto` — `prefers-color-scheme` only signals light/dark.                                                                    |
| `transparent` | `body { background: transparent; }`, everything else (accent tokens, text color) same as `light`. Distinct from Standalone/Fragment's own "no theme" behavior (`html-output-structure.md`) — this is a standalone document that simply doesn't paint its own page background, e.g. for embedding via `<iframe>` over a colored host page. |

Default: `light`. Applies uniformly regardless of `colorPalette`/`headingStyle`/etc. — orthogonal
axis, same relationship `document-style-options-pdf-docx.md`'s fields already have to each other.

## 5. Dark-mode activation strategy (source doc "New" item 10)

Two mechanisms, selected implicitly by the `backgroundTheme` value chosen in §4 — not a
separate field, since `light`/`dark`/`sepia` vs `system-auto` already fully determines which
applies:

- **Manual** (`backgroundTheme` is `light`/`dark`/`sepia`/`transparent`): tokens are resolved
  server-side at export time into fixed CSS custom-property values, exactly like every other
  preset in this app. No client-side logic in the exported file.
- **Automatic** (`backgroundTheme` is `system-auto`): the exported `<style>` block defines the
  light token set in `:root` and the dark token set again inside
  `@media (prefers-color-scheme: dark) { :root { ... } }` — the browser switches at render time
  with zero JS, and it re-evaluates live if the reader's OS theme changes while the document stays
  open. This is the only `backgroundTheme` value that needs no export-time color decision beyond
  "which ten-palette entry."

## 6. API contract

`POST /api/documents/export` grows six fields total from this stage (five from §2's parity
prerequisite, `pageBreakOnH1` unchanged, plus `backgroundTheme`):

| Field             | Type                                                                     | Required when                                                                                                      |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `fontPreset`      | one of `presets.listPresets('document-font')`                            | always (was docx/pdf only)                                                                                         |
| `colorPalette`    | one of `presets.listPresets('document-palette')`                         | always (was docx/pdf only)                                                                                         |
| `headingStyle`    | `HEADING_STYLES` enum                                                    | always (was docx/pdf only)                                                                                         |
| `codeBlockStyle`  | `CODE_BLOCK_STYLES` enum                                                 | always (was docx/pdf only)                                                                                         |
| `tableStyle`      | `TABLE_STYLES` enum                                                      | always (was docx/pdf only)                                                                                         |
| `pageBreakOnH1`   | `boolean`                                                                | `format` is `docx`/`pdf` (unchanged)                                                                               |
| `backgroundTheme` | `"light"` \| `"dark"` \| `"sepia"` \| `"system-auto"` \| `"transparent"` | `format` is `"html"` only — PDF/`.docx` don't have a background concept (§1's white-page invariant) and never will |

Invalid/missing values produce the standard 400 `{ error }` shape via `zod`, same pattern as
every existing field.

## 7. Client UI

- `StyleOptionsPanel.jsx`'s `showPrintOptions` gate (currently: only "Document Style" shows for
  `format: html`, everything else is PDF/`.docx`-only) is replaced by two overlapping gates: the
  five §2 sections (Font, Palette, Code Block, Table Style, Header Styling) now show for **every**
  format, not just docx/pdf; "Page Breaks" stays docx/pdf-only; a new "Theme" section (the
  `backgroundTheme` radiogroup, `BackgroundThemeSelector.jsx`, same `role="radio"`/`aria-checked`
  pattern as `StylePresetSelector.jsx`) shows **only** for `format: "html"`.
- `DocumentConverterApp.jsx` gains `backgroundTheme` state (default `'light'`); `handleExport`
  and the `style`/`edit` routes thread it through alongside the existing style fields.
- `DocumentPreview.jsx` gains a `data-background-theme` attribute; `index.css` gains
  `[data-output-type='html'][data-background-theme='dark']` rules mirroring §4's table, so the
  live preview shows the dark page background/tokens before export, same pattern as every other
  `data-*`-driven preview rule in this file.
- `EditExportStep.jsx`'s export summary needs a real label for `backgroundTheme` alongside its
  existing `STYLE_LABELS`-style maps — `style-panel-expansion.md`'s "Delivered" section notes this
  exact kind of duplicated-mapping miss happened before; call it out explicitly here so it isn't
  repeated.

## 8. Out of scope

- Fragment output mode and its "no theme applied" rule — `html-output-structure.md`.
- Link hover/visited colors, responsive/mobile behavior, font loading — `html-reader-polish.md`.
- Any interactive JS (copy buttons, TOC, collapsible sections) — `html-interactive-extras.md`.
- Syntax highlighting / `codeTheme` — cut from this round entirely (see intro); `ROADMAP.md`'s
  existing candidate is unchanged.
- Changing PDF/`.docx` in any way — `renderPrintDocument`, `exportPdf`, `docxBuilder.js` untouched.
- Free-form custom colors — presets only, same `PROJECT_PLAN.md` §6 stance as always.

## 9. Security & error handling

No new surface: `backgroundTheme` and the five now-always-required fields are validated against
fixed enums/preset-registry lookups (`zod`), same `ApiError`/central-handler shape as every other
field. No change to the Markdown→HTML sanitize pipeline (`server/shared/markdown.js`) — this spec
only changes the `<style>` block wrapped around already-sanitized content.

## 10. Acceptance criteria (EARS)

Verification: **[A]** automated, **[M]** manual.

### Parity prerequisite

1. THE server SHALL require `fontPreset`/`colorPalette`/`headingStyle`/`codeBlockStyle`/
   `tableStyle` for `format: "html"`, same as `docx`/`pdf` today. [A]
2. `format: "html"` output SHALL apply `colorPalette`'s `accent`/`accentSoft`,
   `headingStyle`'s heading treatment, `codeBlockStyle`'s code background, and `tableStyle`'s
   border/header/text rules, matching PDF's existing rendering for the same inputs (minus
   `pageBreakOnH1`/`@page`, which HTML never emits). [A/M]
3. `pageBreakOnH1` SHALL remain optional and unused for `format: "html"`. [A]

### Dark tokens & theme

4. THE server SHALL expose `accentDark`/`accentSoftDark`/`softText`/`softTextDark` on every
   `document-palette` entry, matching `claude/specs/all-palettes-light-dark.html`'s values. [A]
5. WHEN `backgroundTheme` is `dark`, THE page background SHALL be `DARK_SURFACE_BG`, headings/
   links/code/table rules SHALL resolve to the `*Dark` token variants, and table header text
   SHALL use `TABLE_HEADER_TEXT_DARK` instead of the light ink. [M]
6. WHEN `backgroundTheme` is `dark` and `codeBlockStyle` is `grey` or `tableStyle` is `black`/
   `palette-header`, THE rendered colors SHALL remain legible against the dark background (not
   the unmodified light-page neutrals). [M]
7. WHEN `backgroundTheme` is `system-auto`, THE exported HTML SHALL contain both a light and a
   dark custom-property set, the dark set gated behind
   `@media (prefers-color-scheme: dark)`, with no client-side JS. [A]
8. WHEN `backgroundTheme` is `light` (default) alongside default `colorPalette`/`headingStyle`/
   `codeBlockStyle`/`tableStyle`, THE HTML output SHALL render with white background, the
   default palette's `accent`/`accentSoft`/`softText` (§2.1's accepted default-appearance
   change), and no forced page-background beyond that. [A]
9. WHEN `backgroundTheme` is `transparent`, THE `<body>` SHALL have no background fill while
   every other token (accent/text/etc.) still resolves per the light set. [M]

### Client

10. THE style panel SHALL show Font/Palette/Code Block/Table Style/Header Styling for every
    `outputType`, not just `document`. [M]
11. THE style panel SHALL show a Theme section (background-theme picker) only when the format is
    `html`. [M]
12. THE live preview SHALL visually reflect the selected `backgroundTheme` when previewing HTML
    output. [M]
13. THE export summary (`EditExportStep.jsx`) SHALL show a real label for the selected
    `backgroundTheme`, not a blank/undefined value. [A]

## 11. Build order

1. Server: extend `document-palette` with the four new fields + `DARK_SURFACE_BG`/
   `TABLE_HEADER_TEXT_LIGHT`/`TABLE_HEADER_TEXT_DARK`/dark-neutral constants (§3, §3.1) →
   `renderStandaloneHtmlDocument` (§2, sharing `resolvePrintStyle`/`headingStyleCss`) →
   `backgroundTheme` resolution/CSS (§4–§5) → `routes.js` schema changes (§6), tests alongside
   each (CSS-string/custom-property assertions, `system-auto`'s dual-block assertion, the §2.1
   default-appearance regression pinned to its _new_ expected values).
2. Client: `BackgroundThemeSelector.jsx` → `StyleOptionsPanel.jsx` gating changes → `DocumentPreview.jsx`/`index.css` dark-theme preview rules → `DocumentConverterApp.jsx` state wiring →
   `EditExportStep.jsx` label map → `api.js`, tests alongside each.
3. Manual pass: all 10 palettes × 5 `backgroundTheme` values is too large to eyeball exhaustively
   — spot-check `light`/`dark`/`system-auto` (incl. actually toggling OS theme for `system-auto`)
   across 2–3 palettes, plus every `codeBlockStyle`/`tableStyle` combination once each on `dark`
   to confirm §3.1's legibility fix. Update `README.md` for the new fields; tick this stage in
   `claude/specs/stages/README.md`.

## 12. Open questions for review

- §2.1: accepting HTML's default-appearance change (grey→blue code blocks, unstyled→blue links) —
  flag if you'd rather HTML keep its exact current look at default settings by picking different
  default field values than PDF's.
- §3.1: proposed `NEUTRAL_GREY_DARK`/`NEUTRAL_INK_DARK` hex — placeholders, not contrast-verified
  the way the palette table's numbers are.
- §4: `sepia`'s hex pair is a guess (no value given in the source doc) — confirm or replace.
- §3.2: `BODY_INK_DARK` reusing `TABLE_HEADER_TEXT_DARK`'s value — reasonable inference, not
  explicitly specified.
