# Stage 8 — Remote, CI, Roadmap

**Status:** 🚧 Partially done — remote connected and CI green (2026-08-08); `ROADMAP.md`
still pending until v1 ships.

## Summary

Per `PROJECT_PLAN.md` §11 item 8, this stage connects a git remote, gets CI actually green,
and writes `claude/ROADMAP.md` for what comes after v1. Nominally the last build-order item —
but the remote/CI half shipped now, ahead of stages 5–7, on purpose (see Notes).

## Delivered so far

- Remote connected: `github.com/stefmcfc/document-converter` (public, pre-existing empty
  repo), `main` pushed and tracking `origin/main`.
- CI green on the first real run, after fixing three issues surfaced only by actually running
  it in GitHub's environment (none were catchable locally):
  - `checks`: `node --test`'s glob CLI argument wasn't reliably resolved on Node 20 → CI (and
    the documented minimum in `package.json`/`README.md`) bumped to Node 22 (`6fc6406`).
  - `secrets-scan`: `gitleaks-action` has an unresolved upstream bug diffing a repo's very
    first push to `main` (`gitleaks/gitleaks-action#199`) → replaced with a direct
    `gitleaks detect` scan of the full checkout (`6fc6406`).
  - `checks` / PDF export tests: `ubuntu-latest` (24.04+) disables unprivileged user
    namespaces by default, breaking Chromium's sandbox → restored the OS capability in CI
    rather than passing `--no-sandbox` to Puppeteer, which would weaken sandboxing for
    content that's Markdown-derived and sometimes AI-generated (`269b0b8`).
- CodeQL passing.
- A stray Dependabot PR bumping `gitleaks-action` (now unused) auto-closed itself once the
  dependency was removed from `ci.yml`; its branch was auto-deleted with it.

## Still pending

- `claude/ROADMAP.md` — deferred until v1 ships (both apps + flow rework + homepage +
  hardening pass), per `PROJECT_PLAN.md` §3's note: §11 (build order) and §12 (acceptance
  checklist) serve that role until then.

## Acceptance criteria (EARS)

1. THE `main` branch SHALL be pushed to and tracked against a GitHub remote. [A — `git status`]
2. WHEN a push to `main` occurs, THE `CI`, `CodeQL`, and `secrets-scan` workflows SHALL all
   complete with a passing conclusion. [A — GitHub Actions]
3. WHEN v1 ships (stages 4–7 complete), THEN `claude/ROADMAP.md` SHALL exist, documenting
   post-v1 milestones, and `PROJECT_PLAN.md` §11/§12 SHALL be considered historical from that
   point on. [M]

## Notes — why this shipped early

`claude/migration-notes.md`'s "Lessons learned" section explicitly flags that the predecessor
project never connected a remote until its very last session, and says to do it early this
time rather than defer it per §11's literal ordering. Connecting the remote and getting CI
green now — while the repo is still small — caught three real CI-environment bugs cheaply,
before more code and more contributors' pushes would have made each one more expensive to
isolate.
