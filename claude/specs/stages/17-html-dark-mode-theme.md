# Stage 17 — HTML export: dark mode & background theme

**Status:** 📝 Spec drafted, awaiting review or build.

## Summary

Stage A of four for the HTML-output styling work (`claude/ROADMAP.md` candidate area — HTML's
own styling options, deferred by `document-style-options-pdf-docx.md` §1 as a future "Part 2").
Two parts: bring `format: "html"` up to light-mode parity with PDF's existing palette/code-block/
table/header-styling options (it currently has none of them — a gap the source requirements doc
assumed didn't exist), then add dark-surface palette tokens and a `backgroundTheme` control
(Light/Dark/Sepia/System-auto/Transparent) on top.

This is a post-v1 ROADMAP-area item, not part of `PROJECT_PLAN.md` §11's original build order —
numbered 17 to continue this directory's delivery log sequentially after stage 16.

**Full implementation spec:**
[`claude/specs/html-dark-mode-theme.md`](../html-dark-mode-theme.md). This doc tracks delivery
status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/html-dark-mode-theme.md` §10 — see that file for full context per
criterion. 13 criteria total, grouped: parity prerequisite (1–3), dark tokens & theme (4–9),
client (10–13).

## Open questions for review

See `claude/specs/html-dark-mode-theme.md` §12 — the HTML default-appearance change from the
parity prerequisite (§2.1), proposed dark-neutral fallback colors (§3.1), `sepia`'s unspecified
hex pair, and the dark body-ink inference all need explicit sign-off before/at implementation.

## Delivered

Not yet started.
