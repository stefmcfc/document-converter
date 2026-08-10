# Stage 7 — Hardening Pass

**Status:** 📋 Planned, not started.

## Summary

Revisit `PROJECT_PLAN.md` §§9–10 (security, error handling) across both apps together, once
both exist, per §11 item 7. Not new features — this is verification, and any gaps found get
fixed here.

## Planned scope

- Confirm both apps' `enhance`/`export` endpoints are rate-limited identically.
- Confirm no error path in either app leaks a stack trace, file path, or other internal
  detail — audit both apps' route error handling against the one central handler in `app.js`.
- Confirm file upload validation (extension + MIME + 5 MB cap) is identical in both apps'
  `routes.js`.
- Confirm sanitize-at-the-boundary holds for every HTML-producing path in both apps,
  including AI-enhanced content.
- Revisit whether `server/apps/slideDeck/exportService.js`'s and
  `documentConverter/exportService.js`'s Puppeteer browser-lifecycle code (`getBrowser()`/
  idle shutdown) should be extracted to `shared/` — flagged as a candidate, not decided, in
  `claude/specs/document-converter.md` §7.
- Re-run `npm audit --audit-level=high` (server + client) and address anything new.

## Acceptance criteria (EARS)

1. WHERE either app's error response is inspected under any failure path exercised by tests,
   THE response SHALL contain no stack trace, file path, or internal error detail. [A]
2. THE `enhance` and `export` endpoints of both apps SHALL share the same per-IP rate-limit
   configuration (`RATE_LIMIT_MAX`). [A]
3. WHEN a non-`.md` file or a file over 5 MB is uploaded to either app, THE server SHALL
   reject it with the standard `{ error }` shape, before any parsing is attempted. [A]
4. THE full test suite SHALL demonstrate no path where AI-enhanced content reaches the client
   or an export without passing through the shared sanitize pipeline. [A]
5. `npm audit --audit-level=high` SHALL report zero high/critical findings in either
   `package.json`. [A — CI]

## Notes

This stage is explicitly about _verification_, not redesign — anything found that requires a
real design change should get flagged to the user rather than silently fixed here, per
`AGENTS.md`'s "When Unsure" guidance for security-relevant decisions.
