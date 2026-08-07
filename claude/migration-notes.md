# Migration notes — carrying forward from `ai-slide-deck-generator-specs`

One-time bootstrapping record: what's reusable from the old project, what's deliberately
left behind, and why. Written before `PROJECT_PLAN.md` so that plan is informed by this
rather than by copying the old one. Not a living doc — once the initial port (stage 5/6) is
done, this becomes historical.

The old repo is archived at `github.com/stefmcfc/ai-slide-deck-generator-specs`, all history
intact. Nothing here is copied blind — no `.git`, no docs describing the old single-purpose
product. This project starts with fresh history and fresh docs, informed by lessons learned.

## Core model change

Old: slides were the entire content model (Input → Preview → Enhance → Export, all
slide-shaped). New: Markdown is the core content model; slides become one export pipeline
among several, not the foundation everything else sits on. This is the reason for a new
project rather than continuing to amend the old `PROJECT_PLAN.md` — it's not an incremental
feature, it's a different foundation.

Two apps at launch:

- **Slide deck** — today's whole app, basically unchanged: parse → slides → preview/themes
  → AI enhance (improve/expand/notes) → presenter mode → export (PDF one-slide-per-page,
  interactive HTML slideshow) with speaker notes.
- **Document converter** — new: Markdown → linear readable document → AI enhance
  (improve/expand only, no notes/presenter concept) → customizable document styling
  (presets first, per [[export-formats]]) → export as HTML (continuous), Word (`.docx`),
  possibly a document-style PDF.

Plus a homepage in front of both, built as a thin navigation layer (not deeply coupled to
either app) so a third app — or a future split into separate repos — stays cheap.

## Port as code (with adjustments noted)

| Old file                                                                            | New home                  | Adjustment needed                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/utils/ApiError.js`                                                          | shared server code        | none — generic, copy as-is                                                                                                                                                                                                                                     |
| `server/services/aiService.js`                                                      | shared server code        | mode list becomes per-app: slide-deck keeps `improve/expand/notes`, document-converter offers only `improve/expand`                                                                                                                                            |
| Sanitize pipeline (`marked` + `DOMPurify`/`jsdom` usage in `slideGenerator.js`)     | shared server code        | extract as a standalone `renderMarkdown()` — currently embedded inside the slide-specific generator                                                                                                                                                            |
| `express-rate-limit` pattern in `app.js`                                            | shared server pattern     | reapply per app's expensive endpoints (enhance, export)                                                                                                                                                                                                        |
| `server/utils/markdownParser.js` (`---`/heading splitting)                          | `apps/slide-deck` only    | **not shared** — document-converter has no concept of splitting content into chunks                                                                                                                                                                            |
| `server/services/slideGenerator.js`                                                 | `apps/slide-deck` only    | slide-specific assembly, stays with that app                                                                                                                                                                                                                   |
| `server/services/exportService.js` (deck half: Puppeteer, theme CSS, notes)         | `apps/slide-deck`         | this is the "deck pipeline" from [[export-formats]] Stage 1 — port the concept, not the current flat-contract code, since the contract redesign was already agreed and never implemented in the old repo                                                       |
| `exportService.js` (document half)                                                  | `apps/document-converter` | doesn't really exist yet in the old repo (was only spec'd, never built) — build fresh using the `sections` model from [[export-formats]]                                                                                                                       |
| `client/src/services/api.js` pattern                                                | shared client pattern     | one instance per app (different base endpoints), not literally shared code                                                                                                                                                                                     |
| `client/src/components/InputStep.jsx` (paste/upload Markdown)                       | shared client component   | generic enough to use in both apps as-is with minor prop changes                                                                                                                                                                                               |
| `client/src/components/EnhanceStep.jsx` (revert/original tracking)                  | shared client component   | generalize to take a mode list as a prop instead of hardcoding improve/expand/notes                                                                                                                                                                            |
| Theme/preset mechanism (`themes.css`, `ThemeSelector.jsx`)                          | pattern only, not code    | slide-deck's per-slide colour themes and document-converter's heading/font/spacing presets are different shapes (per [[export-formats]] Stage 1's shared preset-registry idea) — rebuild both against one registry mechanism, don't copy `themes.css` verbatim |
| `node:test` conventions, test file structure                                        | pattern only              | keep the lightweight, `[A]`/`[M]`-tagged EARS-driven approach                                                                                                                                                                                                  |
| `.github/workflows/ci.yml`                                                          | pattern only              | rewrite for npm workspaces / multiple app test suites                                                                                                                                                                                                          |
| `sample.md`                                                                         | copy as-is                | harmless fixture, no reason to rewrite                                                                                                                                                                                                                         |
| `.env.example` variable names (`OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`) | shared convention         | keep — AI enhancement is shared infra                                                                                                                                                                                                                          |

## Explicitly not carried forward

- `README.md`, `RUNBOOK.md`, `claude/AGENTS.md`, `claude/PROJECT_PLAN.md`, `claude/ROADMAP.md`,
  `claude/specs/*`, `new-ideas.md` — all describe the old single-purpose product. Superseded
  by this project's own `PROJECT_PLAN.md`/`ROADMAP.md`/`AGENTS.md`, written fresh (informed by
  the old ones, not copied).
- `client/src/components/PresenterMode.jsx` and the interactive-HTML presenter JS — these
  stay conceptually with `apps/slide-deck` (they're deck-shaped, per the split above) but
  weren't in a state worth porting verbatim: M2 was still pending manual QA and never merged
  to `main` in the old repo. Treat as a fresh build informed by the old spec
  (`claude/specs/presenting.md` in the archived repo), not a copy.
- The old flat `/api/export` request contract (`{ slides, theme, format, includeNotes }`) —
  already agreed to be wrong (see [[export-formats]]); the new project should build the
  `deck`/`document`-scoped contract from day one rather than porting the old shape and
  refactoring it again.
- `package.json` / `client/package.json` as they stand — the workspace layout replaces them;
  written fresh in the guardrails stage.

## Design decisions to carry forward (not code — inform `PROJECT_PLAN.md`)

- Deck-shaped vs. document-shaped split, and the `slides -> sections` conversion boundary
  (`claude/specs/export-formats.md` in the archived repo) — this is the foundational data
  model insight for the new project; write it into `PROJECT_PLAN.md`'s data model section
  directly rather than re-deriving it.
- Provider-agnostic AI enhancement (any OpenAI-compatible `OPENAI_BASE_URL`).
- Shared preset-registry mechanism serving both deck themes and document style presets.
- Sanitize-at-the-boundary (never trust client-supplied HTML).
- Rate limiting on expensive endpoints (enhance, export) from day one, not retrofitted.
- EARS-syntax specs (numbered, `[A]`/`[M]` tagged), one spec file per feature under `claude/specs/`.

## Lessons learned — process fixes for this project

- Add a root `CLAUDE.md` pointing at `claude/AGENTS.md` from the first commit — the old
  project's "read this first" convention was never self-loading.
- Stand up minimal client tests (Vitest + React Testing Library) in the same stage the first
  client component is built — the old project had zero client tests for its entire life.
- Test-first for the shared core specifically (Markdown → structured content, the
  deck/document split, the preset registry) — not full TDD project-wide, but these
  foundational contracts are worth nailing via tests before either app builds on top of them.
- Get a git remote connected and CI actually green early, rather than carrying an unchecked
  ROADMAP box indefinitely (the old project never got a remote until its very last session).
