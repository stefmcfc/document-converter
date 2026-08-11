# AGENTS.md — Working Rules for Claude Code on this Project

This file governs _how_ you (Claude Code) should work on this repo, alongside
`PROJECT_PLAN.md`, which governs _what_ to build. This project is a fresh start from
`ai-slide-deck-generator-specs` (archived at
`github.com/stefmcfc/ai-slide-deck-generator-specs`) — what carried forward and why is decided
into `PROJECT_PLAN.md` itself; the bootstrap notes that informed it (`migration-notes.md`) were
removed once v1 shipped and its decisions were fully absorbed here.

## Read First

- Always read `PROJECT_PLAN.md` before starting or resuming work. It's the source of truth
  for architecture, data model, API contracts, and security rules.
- Non-trivial features get a spec in `claude/specs/<feature>.md` before implementation:
  scope, out of scope, API/data-model changes, EARS acceptance criteria.
- Spec acceptance criteria are written in **EARS syntax**: one behaviour per numbered
  statement, tagged `[A]` (automated test) or `[M]` (manual verification), so tests and
  reviews can reference them by number. This practice worked well in the predecessor project
  — keep it.
- If a request conflicts with `PROJECT_PLAN.md` (especially its Out of Scope list), flag the
  conflict rather than silently picking one.

## Working in Stages

`PROJECT_PLAN.md` Section 11 defines the v1 build order. There is no `ROADMAP.md` yet — it
gets created once v1 ships (see the note in `PROJECT_PLAN.md` Section 3), governing
post-v1 milestones the way it did in the predecessor project.

- Stop and check in at the end of each stage before moving to the next — don't chain stages
  together unprompted.
- Within a stage, work through several files/steps without asking each time, as long as
  you're not crossing into another stage's scope.
- If a stage turns out bigger than expected, say so and propose splitting it rather than
  quietly expanding.

## Definition of Done

A stage isn't done until:

- `npm test` and `npm run lint` pass
- New behaviour has tests (see Testing below for what "test-first" applies to)
- **`README.md` is updated if features, endpoints, scripts, or configuration changed** — it
  should document all of these in detail; it drifts silently otherwise. This was a real gap
  in the predecessor project at times — don't let it recur here.
- **`RUNBOOK.md` is created (once there's something operational to document) or updated** if
  how the project is run, verified, or troubleshot changed. It didn't exist in the
  predecessor project until late — this time, start it as soon as there's a real dev loop to
  document (stage 2 or 3), not as an afterthought.
- The relevant item in `PROJECT_PLAN.md` Section 12 (or `ROADMAP.md`, once it exists) is
  ticked
- **The stage's doc in `claude/specs/stages/` is updated** — status, what was actually
  delivered vs. planned, and any deviations/bugs found — and `claude/specs/stages/README.md`'s
  status column reflects it. Don't let this become another README/RUNBOOK-style drift risk.

## Testing

- **Test-first for the shared core** (`server/shared/*`: `markdown.js`, `aiService.js`,
  `presets.js`, `ApiError.js`) — write the test against the intended contract before the
  implementation. Both apps build on these; getting the contract right matters more here than
  anywhere else in the codebase. This is the one place strict test-first is worth the
  discipline — not a project-wide TDD mandate.
- For app-level features (routes, UI components), tests alongside implementation is fine —
  lightweight, not exhaustive. Priority is functional correctness, not coverage percentage.
- **Client tests are not optional this time.** The predecessor project had zero automated
  client tests for its entire life — that gap is explicitly being fixed. Write a
  Vitest/React Testing Library test for a client component in the same stage you build it,
  not deferred to a "backlog" item.
- `npm test` runs both `node --test` (server) and `vitest run` (client) from the root — keep
  it that way as new test files are added.

## Git Workflow

- Branch naming: `feature/<short-name>` / `fix/<short-name>`.
- Husky hooks are configured: `pre-commit` runs `lint-staged` (fast, staged files only),
  `pre-push` runs the full `npm test` + `npm run lint`. Don't bypass these (`--no-verify`)
  without the user's explicit request in that specific instance.
- Commit using [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat:`, `fix:`, `docs:`, `chore:`, with a scope where it helps).
- Merge feature/fix branches into `main` with `--no-ff`. Never delete a branch — retained
  branches are the record of the work.
- Don't merge stage-sized work into `main` until the user has confirmed at the check-in.

## Code Conventions

- Explicit, readable code over clever abstractions. No unnecessary indirection.
- Keep module boundaries clean: `server/shared/*` and `client/src/shared/*` must never import
  from `server/apps/*`/`client/src/apps/*` — dependencies flow one way, apps depend on shared,
  not the other way round, and apps don't depend on each other.
- Comment the _why_, not the _what_.
- Match existing formatting/style rather than introducing new conventions mid-project —
  Prettier/ESLint settle formatting arguments; don't hand-fight them.

## Security & Data Handling

- Sanitize all Markdown-derived HTML server-side (`DOMPurify`) before it reaches the client
  or an export. Never trust client-supplied HTML.
- **Never weaken sanitization, CORS, or rate-limiting as a shortcut** to fix a bug or unblock
  a test. These are the app's actual threat-model defenses (XSS via Markdown injection is the
  main one) — treat them as load-bearing, not incidental.
- **Never log full user-submitted content** (Markdown, slide/document text) to persistent
  logs or error messages. It's arbitrary user content and may contain PII. Log shapes,
  lengths, or ids for debugging — never the raw content.
- **Disclose the AI data flow explicitly, somewhere user-visible** (README/UI): when
  enhancement is enabled, user content is sent to the configured third-party provider. This
  was true-but-unsaid in the predecessor project — say it outright this time.
- No stack traces, file paths, or other internals in any API error response — one central
  error handler per the `ApiError` pattern, full detail logged server-side only.
- File uploads validated by extension and MIME type, size-capped.

## Dependencies

- `helmet` for HTTP security headers, `eslint-plugin-security` for static analysis,
  `zod` for request-body schema validation (replaces hand-rolled `typeof x !== 'string'`
  checks — use it for every new endpoint rather than reintroducing ad hoc validation).
- `npm ci`, not `npm install`, in CI — reproducible, lockfile-verified installs.
- Be cautious about new dependencies with postinstall/install scripts; this environment
  requires explicit approval for them (`npm approve-scripts`) — prefer a documented
  vendor-provided fallback (e.g. `npx puppeteer browsers install chrome`) over blanket
  approval when one exists.
- `eslint-plugin-jsx-a11y` is intentionally **not** installed yet — it caps at ESLint 9 and
  this project is on ESLint 10. Revisit once it (or an equivalent) supports flat config on
  ESLint 10 rather than downgrading the primary linter to accommodate it.
- Dependabot and CodeQL are configured in `.github/` — don't disable their alerts without
  understanding what they flagged.
- Never override `.gitignore` with `git add -f` on anything matching `.env*`, build output,
  or `node_modules`.

## Environment & Secrets

- Never commit `.env` or API keys. Use `.env.example` with placeholder values.
- Assume `OPENAI_API_KEY` is supplied via `.env` and already present in the local
  environment — never ask the user to paste a secret into chat.

## Token Efficiency

- Don't re-read files you already have current content for in this session unless you have
  reason to believe they changed.
- Keep responses focused — a short summary of what changed and why, not a full narration of
  every step.
- Prefer targeted edits over regenerating whole files for small changes.

## When Unsure

- If `PROJECT_PLAN.md` is ambiguous or silent, make a reasonable call, note the assumption
  briefly, and keep moving — unless it's a stage-boundary or security-relevant decision, in
  which case check in first.
