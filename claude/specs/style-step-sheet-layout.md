# Style step: sheet layout, section headers, and copy fixes (spec)

Builds on `claude/specs/document-style-options-pdf-docx.md` (Part 1: PDF/Word style options,
delivered stages 9–10). That spec designed _what_ the options are; this one is a UX pass on
_how they're presented_ on the style step, plus a couple of copy/UI bugs found using them —
scope grew past a quick tweak, per `AGENTS.md`'s "spec it if it's non-trivial" rule.

## 1. Motivation

Stages 9–10 added four new controls (font, color palette, heading style, page break) stacked
inline below the existing style-preset picker, no section headers, sharing the step with the
live preview. Using it surfaced two things worth fixing beyond just "add headers":

- The style-preset picker's descriptions ("Serif type, roomy line spacing...") still describe
  font, but font is no longer that preset's job for PDF/Word exports — Part 1 deliberately
  decoupled font into its own axis (`document-style-options-pdf-docx.md` §2.3) without updating
  this copy. Misleading, worth fixing regardless of the layout change below.
- The font picker's buttons are plain UI-font text — you can't see what a font actually looks
  like without clicking it and checking the preview.

Separately, an inline stack of five things (style preset + four PDF/Word-only controls) plus
the preview competes for the same vertical space. This spec adds an alternative "sheet" layout
— all customisation moved into a dismissible right-side drawer, preview gets the full step to
itself — behind a visible, user-flippable toggle, so both layouts can be compared before
picking one as the default.

## 2. Scope

In scope: the style step's presentation only. No new export-pipeline capability except one
narrow addition — a 5th `headingStyle` value combining "shaded" and "lined" (§5), requested
alongside the layout work and small enough not to warrant its own spec.

Out of scope:

- Anything about `format: "html"`'s own options — still Part 2, untouched, per
  `document-style-options-pdf-docx.md` §1.
- Removing the classic layout — both layouts ship; picking a permanent default is a follow-up
  decision after comparing them, not part of this spec. **Resolved:** removed in
  `claude/specs/stages/16-remove-classic-style-layout.md`, once the growing option count
  (`claude/specs/style-panel-expansion.md`) made the inline stack too cluttered to keep as a
  real alternative — sheet is now the only layout.
- Slide Deck's style step — untouched, independent app.

## 3. Section headers (both layouts)

Every control gets an `<h3>` section header, in this order, identical text in classic and
sheet layouts:

| Header           | Control                          | Shown when           |
| ---------------- | -------------------------------- | -------------------- |
| "Document Style" | `StylePresetSelector` (existing) | always               |
| "Font"           | `FontPresetSelector`             | `format` is docx/pdf |
| "Palette"        | `ColorPaletteSelector`           | `format` is docx/pdf |
| "Header Styling" | `HeadingStyleSelector`           | `format` is docx/pdf |
| "Page Breaks"    | the page-break checkbox          | `format` is docx/pdf |

New `StyleOptionsPanel.jsx` renders exactly this — headers plus controls, gated by
`showPrintOptions` the same way `StyleStep.jsx` already gates them — as the single source of
truth both layouts render, so the two layouts can never drift apart on content, only
presentation.

## 4. Copy/UI fixes

- `StylePresetSelector.jsx`'s `STYLE_PRESETS` descriptions drop the font mention:
  `"Serif type, roomy line spacing, 1-inch margins"` → `"Roomy line spacing, 1-inch margins"`;
  `"Sans-serif type, tight spacing, half-inch margins"` → `"Tight spacing, half-inch margins"`.
  **Known imprecision, accepted deliberately:** for `format: "html"` this preset's
  `headingFont`/`bodyFont` fields are still live (§2.3 of the Part 1 spec — html's rendering
  path was left untouched on purpose), so the old copy was technically still accurate there.
  One shared description string can't be format-conditional without real complexity for a
  cosmetic detail on a format whose own options are already deferred to Part 2 — removing the
  font mention universally is the simpler, if slightly imprecise, call.
- `FontPresetSelector.jsx`'s buttons render their label in the font they represent
  (`style={{ fontFamily: preset.fontFamily }}` on the label), so each option previews itself
  before selection — no more picking blind and checking the preview after.

## 5. Heading style: "Shaded + Lined"

A 5th `headingStyle` value, `shaded-lined`, applying both existing effects together (accent-soft
background band _and_ an accent bottom rule) rather than either alone. New button in
`HeadingStyleSelector.jsx`, not a modifier on the existing four — keeps the control a plain
radiogroup, no mixed single/multi-select interaction to design.

Touches every place `document-style-options-pdf-docx.md` §2.4/§4 already enumerates the four
values — this is additive to that enum, not a redesign of it:

- `server/apps/documentConverter/exportService.js`: `HEADING_STYLES` array, `headingStyleCss()`.
- `server/apps/documentConverter/docxBuilder.js`: `headingParagraphProperties()` — returns both
  `shading` and `border` for this value.
- `client/.../HeadingStyleSelector.jsx`: new entry.
- `client/src/index.css`: `[data-heading-style='shaded-lined']` rule (both declarations).

A short pointer note goes at the top of `document-style-options-pdf-docx.md` §2.4 to this spec,
rather than rewriting that section's now-historical table in place — same pattern
`remove-document-converter-ai-enhancement.md` used against `document-converter.md`.

## 6. Layout toggle

- New `client/src/apps/documentConverter/styleLayoutPreference.js` — pure functions
  (`getStoredLayout`/`setStoredLayout`), `localStorage` key
  `document-converter-style-layout`, values `"classic"`/`"sheet"`. Defaults to `"classic"` so
  nothing changes for anyone who hasn't opted in yet — same "unopted default reproduces prior
  behavior" principle as `accent-palette-switcher.md` EARS 3. A missing/unavailable
  `localStorage` (private browsing, disabled) falls back to `"classic"` rather than throwing.
- New `client/src/apps/documentConverter/StyleLayoutToggle.jsx` — two buttons, "Classic" /
  "Sheet", `role="radiogroup"` matching the existing selector pattern, rendered at the top of
  `StyleStep.jsx` above the style controls. Visible to every user (not a hidden dev flag, per
  the decision behind this spec) — anyone can compare the two layouts.
- `StyleStep.jsx` reads the stored layout into state once via a lazy `useState` initializer
  (synchronous read before first paint — no flash-of-wrong-layout render to guard against,
  unlike `PaletteSwitcher`'s `useLayoutEffect`, since this drives React render output directly
  rather than an out-of-band DOM mutation).

## 7. Sheet layout mechanics

Dismissible overlay drawer, not a permanently-docked side column:

- New `client/src/apps/documentConverter/StyleSheet.jsx` — `role="dialog"`, `aria-modal="true"`,
  a semi-transparent backdrop (`<div className="style-sheet-backdrop">`) covering the viewport,
  the drawer itself fixed to the right edge, full height, containing a header (title + close
  button) and the body (`<StyleOptionsPanel>`). Renders `null` when closed — no hidden DOM,
  no CSS-only show/hide.
- Closes on: the × button, clicking the backdrop, or `Escape` (a `keydown` listener attached
  only while open, removed on close/unmount).
- `StyleStep.jsx` (sheet layout) renders: the layout toggle, a persistent "Customize style"
  trigger button (always present, not just when closed — clicking it while already open is a
  no-op, simpler than tracking whether the click should toggle vs. only-open), the preview, and
  `<StyleSheet>` wrapping the same `<StyleOptionsPanel>` the classic layout uses inline.
  Continue/Back stay outside the sheet, in the step's own chrome — closing the sheet must never
  hide step navigation.
- Sheet defaults **open** on entering sheet-layout mode (`useState(true)`, reset each time
  `StyleStep` mounts) — configuring style is this step's entire purpose, so starting closed
  would just cost an extra click for the common case.

## 8. API/data-model impact

Only §5's addition: `headingStyle` accepts a 5th enum value, `shaded-lined`, everywhere
`document-style-options-pdf-docx.md` §5's table lists the other four
(`plain`/`coloured`/`shaded`/`lined`). No other request/response shape changes — this is
otherwise a pure client-side presentation change.

## 9. Acceptance criteria (EARS)

Verification: **[A]** automated (`node:test`/Vitest), **[M]** manual.

### Section headers & copy

1. THE style step SHALL show a header before each control it renders, using the exact text in
   §3's table, identically in both layouts. [A]
2. THE `StylePresetSelector` descriptions SHALL NOT mention font. [A]
3. THE `FontPresetSelector` buttons SHALL render each option's label in that option's own font
   family. [A]

### Heading style

4. THE heading-style selector SHALL offer `shaded-lined` alongside the existing four values. [A]
5. WHEN `headingStyle` is `shaded-lined`, THE PDF/`.docx` output SHALL show both the
   accent-soft background band and the accent bottom rule on every heading. [A/M]

### Layout toggle & sheet

6. WHERE no layout preference has been chosen yet, THE style step SHALL render the classic
   (pre-this-spec) layout. [A]
7. Selecting a layout SHALL persist across a page reload and across navigating away from and
   back to the style step, via `localStorage`. [A]
8. WHEN the sheet layout is active, THE style step SHALL show the live preview with no inline
   style controls — all controls live in the dismissible sheet. [M]
9. THE sheet SHALL close on its × button, on a backdrop click, and on `Escape`, and SHALL be
   reopenable via the "Customize style" trigger. [M]
10. Closing the sheet SHALL NOT hide the step's Back/Continue controls, and SHALL NOT reset any
    already-chosen style values. [A/M]
11. THE same `StyleOptionsPanel` content (same headers, same controls, same gating on
    `format`) SHALL render in both layouts — verified by exercising both layouts against the
    same props and asserting identical rendered controls. [A]

## 10. Build order

1. Copy/UI fixes first, independent of everything else (§4) — smallest, no dependencies.
2. `shaded-lined` heading style (§5) — server (`exportService.js`, `docxBuilder.js`) then
   client (`HeadingStyleSelector.jsx`, `index.css`), tests alongside, mirroring how the
   original four values were built in stage 9.
3. `StyleOptionsPanel.jsx` — extract the section-headers-plus-controls block out of
   `StyleStep.jsx` unchanged in behavior, so classic-layout tests still pass against it before
   the sheet exists.
4. `styleLayoutPreference.js` → `StyleLayoutToggle.jsx` → `StyleSheet.jsx` → wire into
   `StyleStep.jsx`, client tests alongside each.
5. Manual pass: both layouts through the real dev server, confirm EARS 8–10 by driving the UI,
   not just unit tests (per the stage-3/4 lesson already in this repo's history).
