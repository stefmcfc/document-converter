# Stage 20 — HTML export: interactive extras & table interactivity

**Status:** 📝 Spec drafted, awaiting review or build.

## Summary

Stage D of four, ships **last** (see [stage 17](17-html-dark-mode-theme.md) for the series
overview) — the source requirements doc marked every item here "(optional/nice-to-have)" itself,
and the user confirmed (2026-08-13) it should be the one most willing to slip or get cut if
stages 17–19 run long. Code-block copy button, scroll-spy TOC sidebar (depends on stage 18's
heading anchors), collapsible content sections, sticky table header + row hover. First stage in
the series that embeds a `<script>` block in exported output — a real step up in complexity from
stages 17–19's pure HTML/CSS.

Post-v1 ROADMAP-area item, numbered 20 to continue the delivery log sequentially.

**Full implementation spec:**
[`claude/specs/html-interactive-extras.md`](../html-interactive-extras.md). This doc tracks
delivery status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/html-interactive-extras.md` §9 — see that file for full context per
criterion. 8 criteria total.

## Open questions for review

See `claude/specs/html-interactive-extras.md` §11 — most notably §3's open architectural question
(reuse `markdownAst.js`'s tree vs. add an HTML-parsing dependency for `collapsibleSections`) and
whether `scrollSpyToc`/`tableInteractivity` should be restricted or merely caveated in fragment
mode. Also carries a standing question of whether this stage ships at all, pending how 17–19 go.

## Delivered

Not yet started.
