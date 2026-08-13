# Stage 14 — Style panel expansion

**Status:** ✅ Done. Built on `feature/style-panel-expansion`.

## Summary

Four bundled, independent additions to the style panel: collapsible sections (the panel has
grown to 6-7 headed sections), a third `tableStyle` value (`palette-header` — palette color on
the header background only, border/text stay black), two more `document-style` presets
(`manuscript`, `technical-manual`), and four more `document-font` presets including one
monospace.

This is a post-v1 ROADMAP item, not part of `PROJECT_PLAN.md` §11's original build order —
numbered 14 to continue this directory's delivery log sequentially.

**Full implementation spec:**
[`claude/specs/style-panel-expansion.md`](../style-panel-expansion.md). This doc tracks delivery
status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/style-panel-expansion.md`'s "Acceptance criteria" section — see that
file for full context per criterion. 17 criteria total, grouped: collapsible sections (1-3),
table style (4-7), document styles (8-11), fonts (12-13), section header shading (14-16),
regression (17).

## Open questions for review

Resolved at check-in — all proposals (collapsible default-open, `palette-header` naming, the
four new fonts) approved as drafted. See the spec's "Open questions for review" section.

## Delivered (2026-08-12)

See `claude/specs/style-panel-expansion.md`'s own "Delivered" section for full detail. Summary:
all four items shipped as specced, with one test-driven wording deviation
(`technical-manual`'s description dropped "sans-serif" to satisfy an existing
no-font-in-description test) and two gaps caught during manual verification —
`EditExportStep.jsx`'s separate `STYLE_LABELS` map and `index.css`'s
`data-style-preset`/`data-font-preset` preview rules both needed the same new entries added,
independently of `StylePresetSelector.jsx`/`FontPresetSelector.jsx`. Both fixed, with a
regression test added for the label gap. Manually verified live in the browser (Puppeteer
against the real dev server) and via a direct `exportPdf()`/`exportDocx()` call with a
non-default palette — PDF read back and confirmed visually correct.

**Follow-up round, same day, after seeing the panel live:** flipped the collapsible default from
"all open" to "only Document Style open"; confirmed that Document Style not changing the font is
intentional (font is the separate Font selector's job for PDF/`.docx`). Added section-header
shading, then corrected it the same session — first pass tinted from the document's own
`colorPalette` (wrong axis, reverted), landed on the app chrome's own accent
(`var(--ui-accent-soft)`, already set globally by `PaletteSwitcher.jsx`) — one CSS line, no new
prop or attribute. See the source spec's "Follow-up round" subsection. `npm test`: 158 server +
141 client, all green; `npm run lint` clean.
