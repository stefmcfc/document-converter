# Resume instructions

One-time handoff from the session that built the Slide Deck app, before a multi-day break.
**Delete this file — and the pointer to it at the top of `CLAUDE.md` — once you've followed
it.** It isn't a permanent doc; `claude/AGENTS.md` and `claude/PROJECT_PLAN.md` are.

Suggested first message to open with: _"Read RESUME.md and follow it."_

## Where things stand

Fresh project (superseding `ai-slide-deck-generator-specs`, archived on GitHub). Guardrails,
shared server/client core, and the full **Slide Deck Generator** app (server + client,
presenter mode, PDF/HTML export) are built and committed on `main` — 8 commits, 121 tests,
all passing. **Document Converter app and the real homepage haven't been started.** No git
remote is connected yet.

## Step 1 — Test the app for real before writing more code

Don't start the Document Converter app on top of an unverified foundation. First:

```bash
npm run dev
```

Then in a browser at `http://localhost:5173/slide-deck`:

1. Paste or upload some Markdown, confirm it splits into slides correctly.
2. Try all 3 themes; edit a slide's content and confirm the preview updates.
3. If `OPENAI_API_KEY` is configured in `server/.env`, try AI enhancement (improve/expand/
   notes) and revert.
4. Run the **Presenter Mode manual QA checklist** in `RUNBOOK.md` — this is the one part of
   this app that automated tests can only cover the logic of, not the real
   fullscreen/keyboard experience.
5. Export both PDF and HTML, open the downloaded files.

**If you find bugs:** fix them on a `fix/<name>` branch per `claude/AGENTS.md` before moving
on — don't layer new features on top of a broken foundation. If everything works, no action
needed here, just move on to Step 2.

## Step 2 — Continue the build order

Read `claude/AGENTS.md`, then `claude/PROJECT_PLAN.md` (Section 11 has the full build order —
you're at **stage 4, the Document Converter app**). `claude/migration-notes.md` explains what
carried over from the old project and, importantly, what's deliberately _different_ this
time — the Document Converter has no slide/section-splitting concept at all, unlike the Slide
Deck app; don't reuse that pattern by habit.

Keep doing what worked: test-first for shared/foundational code, tests alongside
implementation for app-level UI (client tests included, not deferred), and stop to check in
at the end of the stage rather than chaining straight into the homepage.

## Step 3 — Clean up this handoff

Once you've acted on the above: delete `RESUME.md`, and remove the "⚠️ First, check whether
`RESUME.md` still exists..." paragraph from the top of `CLAUDE.md`.
