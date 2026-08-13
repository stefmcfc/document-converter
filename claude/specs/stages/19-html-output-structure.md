# Stage 19 — HTML export: output structure & embedding

**Status:** 📝 Spec drafted, awaiting review or build.

## Summary

Stage B of four (see [stage 17](17-html-dark-mode-theme.md) for the series overview). Adds
`outputMode` (`standalone`/`fragment`, for embedding exported HTML into a host page),
`cssDelivery` (`style-block`/`inline`/`custom-properties-only`), fragment CSS scoping
(`.md-content` wrapper), heading anchor ids, and heading-level offset. Builds directly on stage
17's renderer, which has already shipped (`main`, merged 2026-08-13).

Post-v1 ROADMAP-area item. Originally numbered 18; renumbered to 19 when
[stage 18](18-table-header-styling-refinement.md) (an unrelated, cross-format refinement) was
inserted ahead of this HTML-only sub-series — see `claude/specs/stages/README.md`.

**Full implementation spec:**
[`claude/specs/html-output-structure.md`](../html-output-structure.md). This doc tracks delivery
status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/html-output-structure.md` §10 — see that file for full context per
criterion. 11 criteria total.

## Open questions for review

See `claude/specs/html-output-structure.md` §12 — whether `outputMode` belongs on `OutputStep.jsx`
or `StyleOptionsPanel.jsx`, the heading-offset transform mechanism (regex vs. renderer override),
and `cssDelivery`'s value naming.

## Delivered

Not yet started.
