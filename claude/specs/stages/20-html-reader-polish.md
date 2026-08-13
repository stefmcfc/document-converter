# Stage 20 — HTML export: reader-experience polish

**Status:** 📝 Spec drafted, awaiting review or build.

## Summary

Stage C of four (see [stage 17](17-html-dark-mode-theme.md) for the series overview). Link
hover/visited states (reusing stage 17's palette tokens), responsive/mobile CSS (narrow-viewport
scaling, scrollable wide tables), and two "no new work needed" confirmations: HTML sanitization
already exists (`server/shared/markdown.js`'s DOMPurify pass, unrelated to this series) and font
loading strategy has nothing to build yet (every current `document-font` preset is already a
system-font stack). No new API fields or client UI — everything here is baseline rendering
behavior.

Post-v1 ROADMAP-area item. Originally numbered 19; renumbered to 20 when
[stage 18](18-table-header-styling-refinement.md) (an unrelated, cross-format refinement) was
inserted ahead of this HTML-only sub-series — see `claude/specs/stages/README.md`.

**Full implementation spec:**
[`claude/specs/html-reader-polish.md`](../html-reader-polish.md). This doc tracks delivery status
only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/html-reader-polish.md` §8 — see that file for full context per
criterion. 6 criteria total.

## Open questions for review

See `claude/specs/html-reader-polish.md` §10 — reusing `softText` for visited-link color, the
unmeasured `640px` breakpoint/scaling values, and whether `inline` `cssDelivery`'s gaps (no
hover/visited, no responsive rules — surfaced by this stage, recorded against stage 19) are
acceptable or a reason to drop that value.

## Delivered

Not yet started.
