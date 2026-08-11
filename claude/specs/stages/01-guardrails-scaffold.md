# Stage 1 — Guardrails & Scaffold

**Status:** ✅ Done — `72c9cc0`, `6f0dd00`, `fc5d505`.

## Summary

Project skeleton and working rules, with no feature code: `claude/PROJECT_PLAN.md`,
`claude/AGENTS.md`, `claude/migration-notes.md`, the `CLAUDE.md` pointer, ESLint/Prettier
config, git hooks, root `package.json`/dev scripts, and the CI workflow skeleton (`ci.yml`,
`codeql.yml`). Everything later stages build on.

## Delivered

- `CLAUDE.md` — points at `claude/AGENTS.md` first.
- `claude/AGENTS.md` — working rules (testing discipline, git workflow, security rules,
  Definition of Done).
- `claude/PROJECT_PLAN.md` — architecture, contracts, data model, build order (§11).
- `claude/migration-notes.md` — what carried over from `ai-slide-deck-generator-specs` and
  why.
- `eslint.config.js` — flat config: `@eslint/js` recommended + `sonarjs` everywhere,
  `eslint-plugin-security` on `server/**` only, `react-hooks` + browser globals on
  `client/**` only, Node/CommonJS globals elsewhere, Prettier conflict rules disabled last.
- `.prettierrc.json` / `.prettierignore`.
- `.husky/pre-commit` (`lint-staged` — fast, staged-files only) and `.husky/pre-push`
  (`npm test && npm run lint` — full suite).
- Root `package.json`: `dev`/`dev:server`/`dev:client`/`start`/`test`/`lint`/`format`
  scripts, `concurrently` + `nodemon` for the dev loop.
- `.github/workflows/ci.yml` — lint, format check, `npm audit`, full test suite on
  push-to-main and PRs.
- `.github/workflows/codeql.yml` — weekly + push/PR static analysis.

## Acceptance criteria (EARS)

1. WHEN a contributor opens the repo for the first time, THE root `CLAUDE.md` SHALL direct
   them to `claude/AGENTS.md` before any other file. [M]
2. WHEN `npm run lint` is run from the root, THE server and client SHALL both be linted under
   one command. [A — CI]
3. WHEN a commit is made, THE `pre-commit` hook SHALL run `lint-staged` against only the
   staged files, not the full repo. [M]
4. WHEN a push is made, THE `pre-push` hook SHALL block it if `npm test` or `npm run lint`
   fails. [M]
5. WHEN a pull request or a push to `main` occurs, THE CI workflow SHALL run lint, format
   check, `npm audit` (server and client), and the full test suite. [A — CI]
6. THE root `package.json` SHALL provide a single `npm run dev` command that starts both the
   server (with reload) and the client together. [M]

## Notes

- No feature code in this stage, by design (`PROJECT_PLAN.md` §11 item 1).
- `claude/migration-notes.md` (delivered here) was removed at stage 8 once v1 shipped and its
  decisions were fully absorbed into `PROJECT_PLAN.md` — see git history for the original file.
- `claude/specs/` (feature specs) and `claude/specs/stages/` (this directory) didn't exist at
  this point — both were added later; `stages/` retroactively, once stage 4's spec review
  highlighted the value of tracking delivery explicitly rather than only in commit messages.
