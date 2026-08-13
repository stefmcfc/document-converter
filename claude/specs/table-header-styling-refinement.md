# Table style & header styling refinement (spec)

Two independent, additive-but-breaking refinements to controls that already apply to every
export format (`tableStyle`/`headingStyle`, both brought to HTML parity by
`claude/specs/html-dark-mode-theme.md` §2) — bundled into one spec because both live in the same
handful of files (`StyleOptionsPanel.jsx`, `exportService.js`, `docxBuilder.js`, `index.css`),
same precedent as `claude/specs/style-panel-expansion.md`'s bundling. Each item can ship (or be
cut) independently if review disagrees with one and not the other.

Confirmed with the user 2026-08-13: shaded/lined always render in the palette's accent color
regardless of whether the heading text itself is colored; the shading axis is two independent
booleans, not a 3-way enum; `palette-header`'s id is renamed to `palette` (not label-only), now
that removing the old `palette` value frees that id up.

## 1. Table style: two values instead of three, new default

| Today                                                              | After this spec                                                         |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `palette` (default) — border/text/header all `accent`/`accentSoft` | **removed entirely**                                                    |
| `black` — fixed `#1a1a1a` border/text, fixed `#f5f5f5` header      | id/values unchanged, label → **"Default"**, becomes the **new default** |
| `palette-header` — fixed black border/text, `accentSoft` header    | id → **`palette`**, label → **"Palette"**                               |

Net: `TABLE_STYLES` goes from `['palette', 'black', 'palette-header']` to `['black', 'palette']`
— `black` first since it's now the default (matches the existing convention of listing the
default value first, e.g. `document-style`/`codeBlockStyle`). No table style renders
fully-accent-tinted borders/text anymore; the only palette-driven surface left is the header
background on the (renamed) `palette` value.

**Behavior is otherwise identical to today's `black`/`palette-header`** — this is a rename +
default change + one removed option, not a redesign of what the surviving two values look like.

### 1.1 Why the default change is safe to make outright

Today's default (`palette`) is the one value being deleted, so there's no "keep the old default
working" constraint the way earlier specs had — every existing export/preview using the old
default will render differently after this ships (accent-tinted → black), which is the explicit
point of the change, not a regression to guard against.

## 2. Header styling: split into two independent axes

Replaces the single 5-value `headingStyle` enum (`plain`/`coloured`/`shaded`/`lined`/
`shaded-lined`) with **three independent fields**:

| Field           | Type                        | Default   | Controls                                                 |
| --------------- | --------------------------- | --------- | -------------------------------------------------------- |
| `headingColor`  | `"default"` \| `"coloured"` | `default` | Heading text color: unstyled vs. the palette's `accent`. |
| `headingShaded` | `boolean`                   | `false`   | Full-width `accentSoft` band behind the heading.         |
| `headingLined`  | `boolean`                   | `false`   | `accent`-colored bottom rule under the heading.          |

`headingStyle` is removed from the schema entirely — same precedent as
`claude/specs/stages/17-html-dark-mode-theme.md`'s removal of `document-style`'s dead
`headingFont`/`bodyFont` (this app has no external persisted clients to keep a deprecated field
around for, per `PROJECT_PLAN.md`'s no-accounts/no-persistence stance).

### 2.1 Shading/lining color is independent of `headingColor`

**Confirmed:** `headingShaded`/`headingLined` always render in `accent`/`accentSoft`, regardless
of `headingColor`. This makes four combinations possible that didn't exist before — e.g.
`headingColor: 'default'` with `headingShaded: true` renders an accent-tinted band behind
_unstyled_ heading text. Not a bug: the two axes are genuinely orthogonal now, exactly as asked
for. All 2×2×2 = 8 combinations are valid, expanding on today's 5 named combinations (today's
`shaded`/`lined`/`shaded-lined` all implied colored text; that coupling is gone).

### 2.2 CSS/paragraph-property composition (PDF/HTML)

Replaces `headingStyleCss(headingStyle)` in `exportService.js` with a function taking the three
new fields and composing declarations independently, reproducing today's exact padding rule
(shaded's `0.2em 0.5em` padding already covers the bottom edge, so lined-only padding only
applies when shaded is off):

```js
function headingCss({ headingColor, headingShaded, headingLined }) {
  const decls = [];
  if (headingColor === 'coloured') decls.push('color: var(--doc-accent);');
  if (headingShaded) decls.push('background: var(--doc-accent-soft);');
  if (headingLined) decls.push('border-bottom: 2px solid var(--doc-accent);');
  if (headingShaded) decls.push('padding: 0.2em 0.5em;');
  else if (headingLined) decls.push('padding-bottom: 0.2em;');
  if (decls.length === 0) return '';
  return `h1, h2, h3, h4, h5, h6 { ${decls.join(' ')} }`;
}
```

Used by both `renderPrintDocument` (PDF) and `renderStandaloneHtmlDocument` (HTML) — same
function, same as today's shared `headingStyleCss`.

### 2.3 `.docx` (`docxBuilder.js`)

`headingParagraphProperties(headingStyle, ...)` → `headingParagraphProperties(headingShaded,
headingLined, accent, accentSoft)`:

```js
function headingParagraphProperties(headingShaded, headingLined, accent, accentSoft) {
  const properties = {};
  if (headingShaded) {
    properties.shading = { fill: stripHash(accentSoft), type: ShadingType.CLEAR, color: 'auto' };
  }
  if (headingLined) {
    properties.border = {
      bottom: { style: BorderStyle.SINGLE, color: stripHash(accent), size: HEADING_BORDER_SIZE },
    };
  }
  return properties;
}
```

`headingParagraph`'s `headingTextColor` becomes `headingColor === 'coloured' ? accent :
undefined` — independent of `headingShaded`/`headingLined`, matching §2.1.

## 3. API contract

`POST /api/documents/export` — field changes, all still required for every format (unchanged
from stage 17's "universal" precedent):

| Field           | Before                                                                   | After                                                      |
| --------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `tableStyle`    | `"palette"` \| `"black"` \| `"palette-header"`, default `"palette"`      | `"black"` \| `"palette"`, default `"black"`                |
| `headingStyle`  | `"plain"` \| `"coloured"` \| `"shaded"` \| `"lined"` \| `"shaded-lined"` | **removed**                                                |
| `headingColor`  | —                                                                        | `"default"` \| `"coloured"`, default `"default"` (**new**) |
| `headingShaded` | —                                                                        | `boolean`, default `false` (**new**)                       |
| `headingLined`  | —                                                                        | `boolean`, default `false` (**new**)                       |

Invalid/missing values produce the standard 400 `{ error }` shape via `zod`, same pattern as
every existing field. `routes.js`'s `PRESET_STYLE_FIELDS` array grows the three new fields and
drops `headingStyle`.

## 4. Client UI

- **`TableStyleSelector.jsx`**: `TABLE_STYLES` becomes two entries (`black`/"Default" first,
  `palette`/"Palette" second), same radiogroup component/pattern, no structural change.
- **`HeadingStyleSelector.jsx`** replaced by two controls, both inside the existing "Header
  Styling" `<details>` section in `StyleOptionsPanel.jsx` (not split into two separate
  top-level sections — the panel already has 7 sections; two clearly-labeled sub-groups inside
  one section keeps the accordion list from growing, per `style-panel-expansion.md`'s standing
  concern about section count. Flagged in §7 as an assumption worth confirming, since "split
  into two sets of functionality" could also mean two separate sections.):
  - `HeadingColorSelector.jsx` — 2-option radiogroup (Default/Coloured), same pattern as
    `TableStyleSelector.jsx`.
  - Two plain checkboxes, "Shaded background" and "Lined bottom border" (same `<label>`+
    `<input type="checkbox">` pattern the existing `pageBreakOnH1` control already uses),
    independently toggleable.
- **`StyleOptionsPanel.jsx`**: "Header Styling" section's content becomes the color radiogroup
  plus the two checkboxes, stacked; props grow `headingColor`/`onHeadingColorChange`/
  `headingShaded`/`onHeadingShadedChange`/`headingLined`/`onHeadingLinedChange`, replacing
  `headingStyle`/`onHeadingStyleChange`.
- **`DocumentConverterApp.jsx`**: `headingStyle` state (`useState('plain')`) replaced by three:
  `headingColor` (`'default'`), `headingShaded` (`false`), `headingLined` (`false`); `tableStyle`
  default changes from `'palette'` to `'black'`. All five thread through `StyleStep`/
  `EditExportStep`/`handleExport` the same way the existing fields already do.
- **`DocumentPreview.jsx`**: `data-heading-style` attribute replaced by `data-heading-color`/
  `data-heading-shaded`/`data-heading-lined`; `data-table-style` keeps its name, values change.
- **`index.css`**: `[data-table-style='palette']`'s old fully-tinted rule set is deleted (it's
  the removed option); `[data-table-style='palette-header']` rules are renamed to
  `[data-table-style='palette']` (values unchanged). `[data-heading-style='...']` rules (5 of
  them, keyed by the old enum) are replaced by three independently-combinable rules keyed by the
  new attributes:
  ```css
  .document-preview[data-heading-color='coloured'] h1,
  ... h6 {
    color: var(--doc-accent);
  }
  .document-preview[data-heading-shaded='true'] h1,
  ... h6 {
    background: var(--doc-accent-soft);
  }
  .document-preview[data-heading-lined='true'] h1,
  ... h6 {
    border-bottom: 2px solid var(--doc-accent);
  }
  .document-preview[data-heading-shaded='true'] h1,
  ... h6 {
    padding: 0.2em 0.5em;
  }
  .document-preview[data-heading-shaded='false'][data-heading-lined='true'] h1,
  ... h6 {
    padding-bottom: 0.2em;
  }
  ```
  (exact selector list to be written out per heading level like the current rules, elided here
  for brevity — same shape as today's).
- `EditExportStep.jsx` — no change (heading/table style were never shown in the export summary
  line, same as font/palette today).

## 5. Out of scope

- Any other Table Style/Header Styling values beyond the ones described (e.g. no third color
  option, no independent per-axis palette override).
- Font/palette/code-block-style/backgroundTheme — untouched by this spec.
- `.docx` table rendering — still N/A regardless of `tableStyle`'s value (tables already degrade
  to flattened plain-text paragraphs, unaffected by this spec, same as always).
- Persisting or migrating old `headingStyle`/old `tableStyle: 'palette'` values — this app has no
  persistence layer for style selections (chosen fresh each session), so there's nothing to
  migrate.

## 6. Security & error handling

No new surface: all five fields (two table, three heading) are validated against fixed
enums/booleans via `zod`, same `ApiError`/central-handler shape as every other field.

## 7. Open questions for review

- §4: whether "Header Styling" stays one section with two sub-groups, or should split into two
  separate top-level `<details>` sections (e.g. "Header Color" and "Header Shading") — leaning
  toward keeping one section to avoid growing the panel's section count, but this is a judgment
  call worth a second opinion.
- §2.1's accent-regardless-of-color choice is already confirmed, but the resulting "shaded band
  behind uncolored text" look hasn't been eyeballed yet — worth a quick visual check once built,
  in case it reads as visually odd enough to reconsider (not blocking the build either way).
- Exact wording for the two new checkbox labels ("Shaded background" / "Lined bottom border") —
  proposals, happy to adjust to match the app's existing tone.

## 8. Acceptance criteria (EARS)

Verification: **[A]** automated, **[M]** manual.

### Table style

1. `TABLE_STYLES` SHALL expose exactly two values, `black` and `palette`, in that order. [A]
2. THE default `tableStyle` (unset in client state) SHALL be `black`. [A]
3. `tableStyle: 'black'` SHALL render fixed `#1a1a1a` border/text and `#f5f5f5` header
   background, regardless of `colorPalette` — identical to today's `black` behavior. [A]
4. `tableStyle: 'palette'` SHALL render fixed `#1a1a1a` border/text and an `accentSoft` header
   background — identical to today's `palette-header` behavior, under the new id. [A]
5. THE server SHALL reject `tableStyle: 'palette-header'` and the old fully-tinted `'palette'`
   semantics no longer exist anywhere in the codebase. [A]

### Header styling

6. THE server SHALL require `headingColor`/`headingShaded`/`headingLined` for every format;
   `headingStyle` SHALL no longer be read anywhere in the codebase (a request that still sends
   it is simply ignored, same as any other unrecognized field — this schema isn't `.strict()`
   elsewhere either). [A]
7. WHEN `headingColor` is `coloured`, heading text SHALL render in `accent`, independent of
   `headingShaded`/`headingLined`. [A/M]
8. WHEN `headingShaded` is `true`, headings SHALL show an `accentSoft` background band spanning
   the full content width, regardless of `headingColor`. [A/M]
9. WHEN `headingLined` is `true`, headings SHALL show an `accent`-colored bottom rule, regardless
   of `headingColor`. [A/M]
10. WHEN both `headingShaded` and `headingLined` are `true`, the rendered heading SHALL show both
    effects together with the same combined padding today's `shaded-lined` value produced. [A/M]
11. All 8 combinations of the three fields SHALL render without error across HTML, PDF, and
    `.docx`. [A]
12. Defaults (`headingColor: 'default'`, `headingShaded: false`, `headingLined: false`) SHALL
    reproduce today's `plain` heading look exactly — no default-appearance change for headings
    (unlike table style, where the default value itself changes). [A]

## 9. Build order

1. Server: `TABLE_STYLES`/lookup tables (§1) → `headingCss`/`headingParagraphProperties`
   restructure (§2.2–§2.3) → `routes.js` schema changes (§3), tests alongside each (string/regex
   assertions on generated CSS, `.docx` XML assertions for shading/border/color per the existing
   `documentConverter.docxBuilder.test.js` pattern).
2. Client: `TableStyleSelector.jsx` two-entry update → `HeadingColorSelector.jsx` (new,
   replacing `HeadingStyleSelector.jsx`) → two checkboxes in `StyleOptionsPanel.jsx` → `index.css`
   rule restructure → `DocumentConverterApp.jsx`/`DocumentPreview.jsx`/`EditExportStep.jsx` state
   wiring, tests alongside each.
3. Manual pass: all 8 heading combinations × both table styles is 16 combinations, too many to
   eyeball exhaustively — spot-check each axis toggled independently once (color alone, shaded
   alone, lined alone, all three together) across HTML/PDF, plus confirm `.docx` XML shape for a
   representative combination. Update `README.md`'s `/export` field list; tick this stage in
   `claude/specs/stages/README.md`.
