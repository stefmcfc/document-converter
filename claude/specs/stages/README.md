# Development Stages

Tracks delivery status against `claude/PROJECT_PLAN.md` §11's build order. One doc per stage,
each self-contained: what it delivers, EARS acceptance criteria, and anything else worth
recording (deviations, deferred items, verification notes, open questions). Update the
status/summary here — and in the stage's own doc — at that stage's check-in.

| #   | Stage                                                 | Status  | Doc                                                                            |
| --- | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| 1   | Guardrails & scaffold                                 | ✅ Done | [01-guardrails-scaffold.md](01-guardrails-scaffold.md)                         |
| 2   | Shared core                                           | ✅ Done | [02-shared-core.md](02-shared-core.md)                                         |
| 3   | Slide Deck app                                        | ✅ Done | [03-slide-deck-app.md](03-slide-deck-app.md)                                   |
| 4   | Document Converter app                                | ✅ Done | [04-document-converter.md](04-document-converter.md)                           |
| 5   | App flow & nav rework                                 | ✅ Done | [05-app-flow-rework.md](05-app-flow-rework.md)                                 |
| 6   | Homepage                                              | ✅ Done | [06-homepage.md](06-homepage.md)                                               |
| 7   | Hardening pass                                        | ✅ Done | [07-hardening-pass.md](07-hardening-pass.md)                                   |
| 8   | Remote, CI, roadmap                                   | ✅ Done | [08-remote-ci-roadmap.md](08-remote-ci-roadmap.md)                             |
| 9   | Document style options (Part 1: PDF/Word), server     | ✅ Done | [09-document-style-pdf-docx-server.md](09-document-style-pdf-docx-server.md)   |
| 10  | Document style options (Part 1: PDF/Word), client     | ✅ Done | [10-document-style-pdf-docx-client.md](10-document-style-pdf-docx-client.md)   |
| 11  | Style step: sheet layout, section headers             | ✅ Done | [11-style-step-sheet-layout.md](11-style-step-sheet-layout.md)                 |
| 12  | Merge the Word/PDF flow                               | ✅ Done | [12-merge-docx-pdf-flow.md](12-merge-docx-pdf-flow.md)                         |
| 13  | Code block & table neutral style options              | ✅ Done | [13-code-table-neutral-styles.md](13-code-table-neutral-styles.md)             |
| 14  | Style panel expansion                                 | ✅ Done | [14-style-panel-expansion.md](14-style-panel-expansion.md)                     |
| 15  | Edit step UX polish                                   | ✅ Done | [15-edit-step-ux-polish.md](15-edit-step-ux-polish.md)                         |
| 16  | Remove the classic style-step layout                  | ✅ Done | [16-remove-classic-style-layout.md](16-remove-classic-style-layout.md)         |
| 17  | HTML export: dark mode & background theme             | ✅ Done | [17-html-dark-mode-theme.md](17-html-dark-mode-theme.md)                       |
| 18  | Table style & header styling refinement               | 📝 Spec | [18-table-header-styling-refinement.md](18-table-header-styling-refinement.md) |
| 19  | HTML export: output structure & embedding             | 📝 Spec | [19-html-output-structure.md](19-html-output-structure.md)                     |
| 20  | HTML export: reader-experience polish                 | 📝 Spec | [20-html-reader-polish.md](20-html-reader-polish.md)                           |
| 21  | HTML export: interactive extras & table interactivity | 📝 Spec | [21-html-interactive-extras.md](21-html-interactive-extras.md)                 |

**Status legend:** ✅ Done · 🚧 In progress / partially done · 📝 Spec drafted, awaiting review
or build · 📋 Planned, not started.

Stages 1–8 map 1:1 to `claude/PROJECT_PLAN.md` §11's build order. Stages 9+ are post-v1
`claude/ROADMAP.md` work — numbered sequentially to keep one delivery log, not tied to §11.
Stages 19–21 are a deliberately sequential set (build/check in 19 before starting 20, and so on)
— see [17-html-dark-mode-theme.md](17-html-dark-mode-theme.md)'s summary for why they're split
this way rather than one stage. Stage 18 (table style & header styling refinement) was inserted
ahead of that set once stage 17 shipped — it applies uniformly across every format rather than
being HTML-specific, so it isn't part of that sequential run; stages 19–21 (originally numbered
18–20) were renumbered to make room for it.
This directory tracks _delivery_, not requirements or architecture — see `PROJECT_PLAN.md` /
`ROADMAP.md` for those. A stage doc may point at a `claude/specs/<feature>.md` file instead of
duplicating it wholesale (stage 4 does this; stages 9–10 do too).

**Note:** stage 8 shipped its "connect remote + verify CI green" sub-item ahead of stages 5–7
— see that stage's doc for why.
