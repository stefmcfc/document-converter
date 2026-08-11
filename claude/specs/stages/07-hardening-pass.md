# Stage 7 — Hardening Pass

**Status:** ✅ Built (2026-08-11), awaiting user sign-off before merge.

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

## Delivered (2026-08-11)

Verification pass across both apps found the security/error-handling requirements already
holding, with one real test-coverage gap and one flagged design decision:

- **Rate limiting** — `enhance`/`export` in both apps use an identical `expensiveLimiter`
  (same `windowMs`, `RATE_LIMIT_MAX` source, 429 handler shape). Already covered by
  `slideDeck.rateLimit.test.js` / `documentConverter.rateLimit.test.js`. No change needed.
- **Error handling** — one central handler in `app.js` produces `{ error }` for both apps;
  both `routes.js` files route every failure through `ApiError`/`next(err)`. Already covered
  by "responses never leak a stack trace" in both apps' `api.test.js`. No change needed.
- **Upload validation** — extension + MIME + 5 MB cap, identical `multer` config in both
  `routes.js`. Non-.md rejection was already tested; **the >5 MB case was not** — added
  `POST /api/{slide-deck,documents}/upload rejects a file over the 5 MB limit` to both
  `api.test.js` files (EARS 3 gap, now closed).
- **Sanitize-at-the-boundary** — every HTML-producing path (client preview, HTML export, PDF
  export) routes through `shared/markdown.js`'s `render()`, exercised with `<script>`/
  `onerror`/`javascript:` payloads across `markdown.test.js`, both `exportService.test.js`
  files, `slideGenerator.test.js`, and both `api.test.js` files. AI-enhanced content reaches
  export through the same `render()` call as user-typed content — no separate, unsanitized
  path. The `.docx` AST path (`markdownAst.js`) never touches HTML at all — raw `html` tokens
  are dropped (not degraded to text), and links carry only `href`/plain text into native Word
  runs — so it isn't a sanitize-pipeline gap, just a different (non-HTML) output format.
- **Puppeteer browser lifecycle** — the `getBrowser()`/idle-shutdown block was byte-identical
  in both `exportService.js` files. Flagged to the user rather than decided unilaterally (per
  this stage's own "not decided" note); extraction was approved and shipped as
  `server/shared/puppeteerBrowser.js`, now a single shared browser instance for both apps
  instead of one each. Verified both apps' PDF export still work, including back-to-back in
  the same process (confirming the shared singleton behaves correctly across both apps, not
  just within one).
- **`npm audit --audit-level=high`** — zero findings in both `package.json` (root/server and
  `client/`).

Full suite (124 server + 81 client, was 122/81) green, lint clean.

No deviations beyond the two items above (both already anticipated by this stage's own plan).
