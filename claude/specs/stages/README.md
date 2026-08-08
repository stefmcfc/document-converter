# Development Stages

Tracks delivery status against `claude/PROJECT_PLAN.md` §11's build order. One doc per stage,
each self-contained: what it delivers, EARS acceptance criteria, and anything else worth
recording (deviations, deferred items, verification notes, open questions). Update the
status/summary here — and in the stage's own doc — at that stage's check-in.

| #   | Stage                  | Status                             | Doc                                                    |
| --- | ---------------------- | ---------------------------------- | ------------------------------------------------------ |
| 1   | Guardrails & scaffold  | ✅ Done                            | [01-guardrails-scaffold.md](01-guardrails-scaffold.md) |
| 2   | Shared core            | ✅ Done                            | [02-shared-core.md](02-shared-core.md)                 |
| 3   | Slide Deck app         | ✅ Done                            | [03-slide-deck-app.md](03-slide-deck-app.md)           |
| 4   | Document Converter app | 📝 Spec drafted, build not started | [04-document-converter.md](04-document-converter.md)   |
| 5   | Homepage               | 📋 Planned                         | [05-homepage.md](05-homepage.md)                       |
| 6   | Hardening pass         | 📋 Planned                         | [06-hardening-pass.md](06-hardening-pass.md)           |
| 7   | Remote, CI, roadmap    | 🚧 Partially done                  | [07-remote-ci-roadmap.md](07-remote-ci-roadmap.md)     |

**Status legend:** ✅ Done · 🚧 In progress / partially done · 📝 Spec drafted, awaiting review
or build · 📋 Planned, not started.

Stage numbering matches `claude/PROJECT_PLAN.md` §11. This directory tracks _delivery_, not
requirements or architecture — see `PROJECT_PLAN.md` for those. A stage doc may point at a
`claude/specs/<feature>.md` file instead of duplicating it wholesale (stage 4 does this).

**Note:** stage 7 shipped its "connect remote + verify CI green" sub-item ahead of stages 5–6
— see that stage's doc for why.
