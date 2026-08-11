# ROADMAP — Post-v1

v1 shipped 2026-08-11 (stages 1–7 of `PROJECT_PLAN.md` §11 complete: guardrails, shared core,
Slide Deck app, Document Converter app, app flow rework, homepage, hardening pass). This file
now governs what comes next, the way `PROJECT_PLAN.md` §11 (build order) and §12 (acceptance
checklist) did during the build — those sections are historical from this point on, per
`claude/specs/stages/08-remote-ci-roadmap.md` EARS 3.

## Candidates

Each item below was flagged deliberately during the v1 build, not an oversight — it was cheaper
to note and defer than to design in passing. None are scheduled or committed to. Picking one up
still means writing a spec in `claude/specs/<feature>.md` first, per `AGENTS.md`.

- **Syntax highlighting for fenced code blocks.** Client preview, HTML/PDF export, and `.docx`
  all currently render code as plain monospace text; `marked` already emits a `language-X`
  class from the fence's info string that nothing consumes. A highlighter (`highlight.js`/
  `shiki`) for the client preview and HTML/PDF export is a moderate lift; per-token colored
  `.docx` runs (`docxBuilder.js` currently emits one flat monospace `TextRun` per code line,
  deliberately) is substantially larger — tokenizing per language, not a drop-in library call.
- **Consistent visual styling across both apps, including a light/dark mode toggle.** Styling
  grew per-page as each stage shipped (homepage `.home`, step `.panel`, Slide Deck's own
  per-slide `light`/`dark`/`gradient` themes) with no shared light/dark treatment for the
  surrounding chrome — Document Converter's style presets have no dark variant, and the
  homepage/panels have no theme concept at all. Worth doing once, deliberately, across both
  apps.
- **Free-form custom CSS / logo branding.** v1 ships preset-only styling deliberately
  (`PROJECT_PLAN.md` §6); this should extend the existing one preset-registry mechanism rather
  than create a second styling system, once presets have real usage to react to.
- **`.docx` table/image/nested-list support.** v1 degrades all three to plain text
  (`docxBuilder.js`/`markdownAst.js`), a deliberate scope cut agreed at stage 4 kickoff. Revisit
  if the degradation grates in real use.
- **Step 4's format/style summary UI.** Currently one "← Change format/style" link back to
  step 2; an alternative is two separate read-only chips (format, style) linking back to steps
  2 and 3 independently, saving a click when only one needs changing.
- **Document style preset tuning.** The two shipped presets' font/line-height/margin values
  were reasonable defaults chosen at build time, not deliberately designed. Revisit if real
  usage shows they need adjusting.

## Out of scope — not roadmap candidates

`PROJECT_PLAN.md` §1's "Out of Scope (v1)" list mixes the candidates above with project-level
decisions (no accounts/persistence, Markdown-only input, no PPTX export) that aren't expected to
change without a new product conversation. Don't treat those as backlog — they're foundational,
not deferred.
