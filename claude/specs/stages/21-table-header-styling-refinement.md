# Stage 21 — Table style & header styling refinement

**Status:** 📝 Spec drafted, awaiting review or build.

## Summary

Two independent refinements to controls already shared across every export format: `tableStyle`
drops its old fully-accent-tinted value, makes the fixed-black look the default, and renames
`palette-header` → `palette`; `headingStyle`'s single 5-value enum is replaced by three
independent fields (`headingColor`, `headingShaded`, `headingLined`), so font color and the two
decoration types (shaded band, lined rule) can be combined freely instead of only in the five
named combinations today's enum allowed.

Not part of the sequential stages 17–20 HTML sub-series (`claude/specs/html-dark-mode-theme.md`'s
"Staging note") — this applies uniformly to HTML/PDF/`.docx` alike, not an HTML-only add-on.
Numbered 21 to continue the delivery log sequentially.

**Full implementation spec:**
[`claude/specs/table-header-styling-refinement.md`](../table-header-styling-refinement.md). This
doc tracks delivery status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/table-header-styling-refinement.md` §8 — see that file for full
context per criterion. 12 criteria total: table style (1–5), header styling (6–12).

## Open questions for review

See `claude/specs/table-header-styling-refinement.md` §7 — whether "Header Styling" stays one
section with two sub-groups or splits into two top-level sections, the not-yet-eyeballed
"shaded band behind uncolored text" look, and the two new checkbox labels.

## Delivered

Not yet started.
