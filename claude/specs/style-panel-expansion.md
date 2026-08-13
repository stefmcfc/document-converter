# Style panel expansion: collapsible sections, table header-only style, more document styles & fonts

**Status:** ✅ Done. Built on `feature/style-panel-expansion`.

Four independent, additive changes to the style panel bundled into one spec because they all
touch the same handful of files. Each can ship (or be cut) independently if review disagrees
with one and not the others.

## Scope

1. Collapsible sections in `StyleOptionsPanel.jsx` — the panel has grown to 6-7 headed sections
   (Document Style, Font, Palette, Code Block, Table Style, Header Styling, Page Breaks); make
   each section collapsible using its existing `<h3>` header.
2. A third `tableStyle` value: palette color on the header row's background only, border and
   all table text (including header text) stay fixed black — a middle ground between today's
   `palette` (everything tinted) and `black` (nothing tinted).
3. Two more `document-style` presets (join `formal-report`/`compact-outline`).
4. Four more `document-font` presets (join `system-sans`/`classic-serif`/`modern-serif`/
   `humanist-sans`), including one monospace.

Out of scope, consistent with existing precedent:

- `.docx` table styling — still N/A regardless of `tableStyle`'s new value; tables already
  degrade to flattened plain-text paragraphs in `.docx` (unchanged since stage 13).
- `format: "html"` — items 2 and 4 are PDF/`.docx`-only, same gating as the existing print-style
  fields. Item 3 (document-style presets) _does_ reach `format: "html"` (`renderDocumentDocument`
  reads `headingFont`/`bodyFont`/`lineHeight`/`margin` from the same preset set) — both new
  presets need real font values for that reason, not just line-height/margin.
- Any new font-loading mechanism (`@font-face`, web fonts) — every existing font is a system
  font-stack string; the four additions follow the same pattern, no new dependency.
- Persisting collapsed/expanded section state across sessions — component-local only.

## 1. Collapsible sections

**Mechanism:** native `<details>`/`<summary>`, replacing each `<section className="style-options-section"><h3>...</h3>` wrapper in `StyleOptionsPanel.jsx` with
`<details className="style-options-section" open><summary><h3>...</h3></summary>...</details>`.
Chosen over a custom accordion because it's free a11y (keyboard toggle, focus handling,
`aria-expanded` semantics all built in) and needs no new state plumbing —
`eslint-plugin-jsx-a11y` isn't installed yet (`AGENTS.md`), so leaning on native semantics
instead of hand-rolling ARIA is the safer default here.

- **Default state:** only "Document Style" starts `open` (it's the one section shown regardless
  of `showPrintOptions`); every other section starts closed. Revised from this doc's original
  "all open" draft at the first live check-in — with 7 sections, "all open" didn't actually
  read as more scannable, it just moved the wall of controls below the fold instead of removing
  it.
- **State ownership:** uncontrolled (native `<details>` `open` attribute), no React state added.
  Each section remembers its own open/closed state for the life of the mounted component; no
  cross-section, cross-step, or cross-session persistence.
- **Styling:** `client/src/index.css` gets a `.style-options-section summary` rule (cursor
  pointer, remove default marker, add a chevron via `::marker` or a small rotated-arrow
  pseudo-element, focus-visible outline) — cosmetic, no new selector scoping needed since this
  applies identically in both the sheet and inline layouts (`StyleOptionsPanel.jsx` is the
  single source both layouts render, per its existing header comment).
- Applies to all sections uniformly, including "Document Style" (the one section shown
  regardless of `showPrintOptions`).

## 2. Table style: palette header only

New `TABLE_STYLES` enum value `'palette-header'`, alongside existing `'palette'`/`'black'`.

| value                  | border + text (`th`, `td`) | header background (`th`) |
| ---------------------- | -------------------------- | ------------------------ |
| `palette`              | `var(--doc-accent)`        | `var(--doc-accent-soft)` |
| `black`                | `#1a1a1a`                  | `#f5f5f5`                |
| `palette-header` (new) | `#1a1a1a`                  | `var(--doc-accent-soft)` |

Label: "Palette header". Description: "Palette color on the header background only; border and
text stay black."

**Server** (`server/apps/documentConverter/exportService.js`): `renderPrintDocument` currently
computes `tableColor`/`tableHeaderBackground` via two independent ternaries on `tableStyle`
(lines ~214-216) — replace both with a small per-value lookup (e.g. two objects keyed by
`tableStyle`) so a third value doesn't turn into nested ternaries. `TABLE_STYLES` array grows
the one entry; no other server file changes (`routes.js`'s zod schema validates against the
exported array, not a hardcoded list, so it picks the new value up automatically — verify this
against the actual schema before assuming it, but that's the existing pattern for the other two
values).

**Client:**

- `TableStyleSelector.jsx`'s `TABLE_STYLES` array gets the third `{value, label, desc}` entry.
- `client/src/index.css` (~line 657): add a `[data-table-style='palette-header']` rule setting
  `border-color`/`color` to `#1a1a1a` on `th`/`td` — no `th` background override needed, it
  already inherits the palette-driven default (`th { background: var(--doc-accent-soft); }`),
  which is exactly the point of this value.

## 3. Two more document styles

New `document-style` preset entries in `exportService.js` and matching `StylePresetSelector.jsx`
entries:

- **`manuscript`** — `headingFont`/`bodyFont`: `'"Times New Roman", Georgia, serif'`,
  `lineHeight: 2`, `margin: 1.25`. Label "Manuscript", desc "Double-spaced, wide margins — for
  review and markup". Fills a gap: today's two presets are both single-spaced-ish
  (1.6/1.3); nothing serves the classic double-spaced editing/review format.
- **`technical-manual`** — `headingFont`/`bodyFont`: `'Verdana, Geneva, sans-serif'`,
  `lineHeight: 1.45`, `margin: 0.75`. Label "Technical Manual", desc "Clear sans-serif, moderate
  margins — for dense technical content". Fills a gap between `formal-report`'s roomy serif and
  `compact-outline`'s tight margins, aimed at content with a lot of headings/code/tables rather
  than prose.

Both need real `headingFont`/`bodyFont` values (not just `lineHeight`/`margin`) because
`format: "html"` still reads font from this preset set directly (`renderDocumentDocument`) —
see `document-style-options-pdf-docx.md`'s note on the two axes being decoupled only for
PDF/`.docx`.

## 4. Four more fonts

New `document-font` preset entries in `exportService.js` and matching `FontPresetSelector.jsx`
entries, following the existing `{value, label, desc, fontFamily}` shape:

- **`monospace`** — `'"Consolas", "Courier New", monospace'`. Label "Monospace", desc
  "Consolas — fixed-width, technical". (Distinct from the fixed `code, pre` font — this is an
  option for the _document body_ font, e.g. for a spec/changelog that reads like a terminal.)
- **`literary-serif`** — `'Garamond, "Book Antiqua", serif'`. Label "Literary Serif", desc
  "Garamond — elegant, literary".
- **`rounded-sans`** — `'Verdana, Geneva, sans-serif'`. Label "Rounded Sans", desc "Verdana —
  clear at small sizes".
- **`compact-sans`** — `'"Trebuchet MS", "Segoe UI", sans-serif'`. Label "Compact Sans", desc
  "Trebuchet MS — tight, technical".

## 5. Section header accent shading

Added at the same check-in that revised item 1's default-open behavior — small enough to fold
into this spec rather than write a new one.

Each section's `<summary>` gets a background tint matching the **app chrome's own accent** —
the top-right "Accent" switcher (`PaletteSwitcher.jsx`) — not the document's own `colorPalette`
below. First draft got this backwards (tinted from `colorPalette` instead), corrected once the
distinction was pointed out at the live check-in. Applies to every section uniformly, including
"Document Style" and regardless of `outputType`, exactly like the app's other chrome elements
(e.g. `.style-layout-toggle`'s hover state) that already read this same variable.

**Mechanism:** `PaletteSwitcher.jsx` already sets `--ui-accent-soft` globally on
`document.documentElement.style` whenever the Accent switcher changes — a live CSS custom
property every element in the app can already read, no new plumbing needed. `.style-options-section summary` in `index.css` just adds `background: var(--ui-accent-soft);` to its existing rule.
No React prop, no data attribute, no duplicated color values — simpler than the corrected-away
first draft, which threaded `colorPalette` through a `data-color-palette` attribute and
duplicated all ten `document-palette` hex values a third time.

## Acceptance criteria (EARS)

### Collapsible sections

1. THE style panel SHALL render every section (`Document Style`, `Font`, `Palette`, `Code
Block`, `Table Style`, `Header Styling`, `Page Breaks`) as a `<details>` element with its
   existing `<h3>` inside a `<summary>`. [A]
2. THE style panel SHALL render "Document Style" `open` by default and every other section
   closed by default. [A]
3. WHEN a user clicks a section's `<summary>`, THAT section SHALL toggle open/closed without
   affecting any other section's state. [A]

### Table style

4. THE table style panel SHALL offer a third option, "Palette header" (value
   `palette-header`), alongside "Palette" and "Black". [A]
5. WHERE `tableStyle` is `palette-header`, PDF tables SHALL render with `#1a1a1a` borders and
   text (header row included) and a palette-`accentSoft` header background. [A]
6. `.docx` tables SHALL remain unaffected by `tableStyle` regardless of value (still flattened
   plain text) — unchanged from stage 13. [A]
7. The live client preview (`data-table-style='palette-header'`) SHALL visually match rule 5
   (border/text black, header background palette-tinted). [A]

### Document styles

8. THE document style panel SHALL offer four presets total: `formal-report`,
   `compact-outline`, `manuscript`, `technical-manual`. [A]
9. `manuscript` SHALL resolve to `lineHeight: 2`, `margin: 1.25`. [A]
10. `technical-manual` SHALL resolve to `lineHeight: 1.45`, `margin: 0.75`. [A]
11. WHEN `format` is `"html"`, both new presets SHALL apply their `headingFont`/`bodyFont` to
    the rendered document, same mechanism as the existing two presets. [A]

### Fonts

12. THE font panel SHALL offer eight presets total: the existing four plus `monospace`,
    `literary-serif`, `rounded-sans`, `compact-sans`. [A]
13. Selecting `monospace` SHALL apply a fixed-width font-family to the whole PDF/`.docx`
    document body (not just code blocks, which already use a separate fixed monospace font
    regardless of this setting). [A]

### Section header shading

14. EVERY section's `<summary>` background SHALL match the app chrome's current accent
    (`--ui-accent-soft`, the top-right "Accent" switcher), including "Document Style" and
    regardless of `outputType`. [A]
15. WHEN the app chrome accent changes, every section's `<summary>` background SHALL update to
    match, whether that section is open or closed. [A]
16. Changing the document's own `colorPalette` SHALL NOT affect any section's `<summary>`
    background. [M]

### Regression

17. Defaults (`tableStyle: 'palette'`, `stylePreset: 'formal-report'`, `fontPreset:
'system-sans'`) SHALL reproduce today's output exactly — no existing preset's values
    change. [A]

## Build order

1. Server: `TABLE_STYLES` lookup refactor + `palette-header` value → two new `document-style`
   entries → four new `document-font` entries, tests alongside each.
2. Client: `TableStyleSelector.jsx` third option → `index.css` `palette-header` rule →
   `StylePresetSelector.jsx`/`FontPresetSelector.jsx` new entries → `StyleOptionsPanel.jsx`
   `<details>` conversion + `index.css` summary styling, tests alongside each.
3. Manual pass (collapse/expand interaction, all-new-values-through-a-real-export) + stage doc
   "Delivered" update.

## Open questions for review

- Exact hex/font choices above (table 2/3/4) are proposals, not settled — flag any you'd rather
  swap before implementation starts.
- `palette-header` naming: the value name `palette-header` and label "Palette header" are my
  best guess at something self-explanatory next to "Palette"/"Black" — happy to rename.
- Collapsible default-open: chose "all open" to avoid hiding anything on first load. An
  alternative is collapsing everything but "Document Style" and "Font" (the two always-relevant
  ones) by default — worth a second opinion since it's a judgment call, not a correctness issue.

**Resolved at check-in:** all three approved as proposed — collapsible default-open ("I'll
review once the page is live"), `palette-header` naming/labels, and the four new fonts.

## Delivered (2026-08-12)

Everything above, as specced, with one wording deviation and two gaps caught during manual
verification:

- **Wording deviation:** `manuscript`/`technical-manual`'s `StylePresetSelector.jsx`
  descriptions ended up as "Double line spacing, 1.25-inch margins" /
  "Even spacing, 0.75-inch margins" instead of this doc's original drafts — an existing test
  (`descriptions do not mention font`, `style-step-sheet-layout.md` EARS 2) asserts no preset
  description mentions "serif"/"sans", and the draft description for `technical-manual`
  ("Clear sans-serif...") violated it. Reworded to match the existing two presets' spacing/
  margin-only phrasing instead of weakening the test.
- **Gap caught in manual verification, not code review:** two other files independently
  duplicate the preset-id → label/CSS mapping and were missed in the initial build pass —
  `EditExportStep.jsx`'s own `STYLE_LABELS` map (would have shown "undefined" in the export
  summary for the two new document styles) and `index.css`'s `[data-style-preset=...]`/
  `[data-font-preset=...]` preview rules (the six new presets/fonts would have silently fallen
  back to the browser default look in the live preview, PDF/`.docx` unaffected since those read
  straight from `exportService.js`). Both fixed; a regression test
  (`EditExportStep.test.jsx`: "the export summary has a real label for every registered
  document style") now iterates the full preset list instead of asserting on one hardcoded id,
  so a future addition can't silently repeat this.
- Server: `TABLE_STYLES` grew `palette-header`; `renderPrintDocument`'s two table-color
  ternaries became `TABLE_BORDER_TEXT_COLOR`/`TABLE_HEADER_BACKGROUND` lookup objects keyed by
  `tableStyle`. `document-style` preset set grew `manuscript`/`technical-manual`;
  `document-font` grew `monospace`/`literary-serif`/`rounded-sans`/`compact-sans`. `routes.js`
  needed no changes — its zod schema already validates against the exported arrays dynamically.
- Client: `TableStyleSelector.jsx`/`StylePresetSelector.jsx`/`FontPresetSelector.jsx` grew the
  new entries; `StyleOptionsPanel.jsx`'s seven `<section>`s became `<details open>`/`<summary>`;
  `index.css` got the collapsible chevron styling, the `palette-header` preview override, and
  the (initially missing) new preset/font preview rules.
- 8 new/updated server tests (`documentConverter.exportService.test.js`) and 8 new/updated
  client tests across `TableStyleSelector.test.jsx`, `StyleOptionsPanel.test.jsx` (incl. two new
  collapsible-interaction tests), and `EditExportStep.test.jsx`. `npm test`: 158 server (was 155) + 140 client (was 138), all green; `npm run lint` clean.
- Manual verification: live-browser pass via a headless-Chrome Puppeteer script driving the
  actual dev server (not just direct function calls) — confirmed all seven sections render as
  independently-toggling `<details>`, all open by default; selected `manuscript` + `monospace` +
  `palette-header` through the real UI and confirmed the live preview's computed table styles
  matched spec exactly (`#1a1a1a` border/text, palette-tinted header background). Cross-checked
  against a direct `exportPdf()`/`exportDocx()` call with the same options plus a non-default
  `colorPalette: 'red'` — read the generated PDF back and confirmed visually: double-spaced
  monospace body text, and a red-tinted table header with black border/text throughout, exactly
  matching the "Decision" table above. `.docx` buffer also produced a valid zip signature.
  `README.md` updated (preset counts, new `/export` fields, collapsible-section note).

### Follow-up round (2026-08-12): default-closed + header shading

After seeing the panel live, two changes landed on top of the above, plus one question
answered (not a code change):

- **Font not changing with Document Style — confirmed intentional, not a bug.** For PDF/`.docx`,
  font comes exclusively from the separate Font selector (`fontPreset`); `stylePreset` only
  drives `lineHeight`/`margin` there. The two are deliberately decoupled
  (`document-style-options-pdf-docx.md`) so any font can pair with any document style.
  `stylePreset`'s own `headingFont`/`bodyFont` only take effect for `format: "html"`, which has
  no Font section to conflict with (`showPrintOptions` hides it).
- **Collapsible default flipped** from "all open" to "only Document Style open" — see item 1's
  updated bullet above and EARS 2. `StyleOptionsPanel.test.jsx`'s two open/closed tests rewritten
  to match.
- **Section header shading added, then corrected the same session.** First pass tinted headers
  from the document's own `colorPalette` (`data-color-palette` attribute + ten duplicated
  `document-palette` hex values in `index.css`) — wrong axis. Corrected once flagged: headers
  should follow the **app chrome's** accent (the top-right "Accent" switcher), not the
  document's palette. Reverted the attribute/duplicated-hex approach entirely and replaced it
  with one line — `background: var(--ui-accent-soft);` — reusing the custom property
  `PaletteSwitcher.jsx` already sets globally. Net simpler than the first draft: no new prop, no
  attribute, no duplicated colors. See revised §5 and EARS 14-16. The now-meaningless
  `data-color-palette` test in `StyleOptionsPanel.test.jsx` was removed — the shading is pure
  CSS with nothing left to assert on at the component level, consistent with how the app's other
  `--ui-accent`-driven chrome (e.g. `.style-layout-toggle`'s hover state) is untested too.
  Confirmed visually: changing the Accent switcher retints all seven headers (open or closed)
  instantly; changing the document's own Palette selection (tested with Red while Accent stayed
  Green) leaves every header exactly as it was.
- `npm test`: 158 server (unchanged) + 141 client (net +1 vs. the original delivery: +2 new
  collapsible-state assertions, -1 removed palette-attribute test); `npm run lint` clean.
