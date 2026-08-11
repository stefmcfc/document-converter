# Stage 2 — Shared Core (test-first)

**Status:** ✅ Done — `5e66ac1`.

## Summary

The server-side building blocks both apps depend on, written test-first per `AGENTS.md`'s
testing rules — the one place strict TDD was judged worth the discipline (a lesson carried
from the predecessor project, recorded in this project's now-removed bootstrap notes): error
handling, Markdown sanitization, AI enhancement, and the preset registry.

## Delivered

- `server/shared/ApiError.js` — `Error` subclass carrying an HTTP status; the only source of
  client-facing error messages.
- `server/shared/markdown.js` — `render()`: `marked` → `DOMPurify`/`jsdom` sanitize. Shared
  and unopinionated about chunking (chunking is slide-deck-only, added in stage 3).
- `server/shared/aiService.js` — `isAvailable()`/`enhance()`, provider-agnostic via
  `OPENAI_BASE_URL`; JSON-mode fallback, code-fence stripping, per-item failure isolation,
  provider errors mapped to user-safe `ApiError`s.
- `server/shared/presets.js` — named preset-set registry (`definePresetSet`/`getPreset`/
  `isValidPreset`/`listPresets`), `Map`-backed to avoid prototype-pollution via preset ids
  that often come straight from a request body.
- `server/shared/validate.js` — `parseBody(schema, body)`: the one place `zod` validation
  errors become `ApiError(400, ...)`, used by every route in both apps.
- Tests: `apiError.test.js`, `markdown.test.js`, `aiService.test.js`, `presets.test.js`,
  `validate.test.js` — all written before their implementation.

## Acceptance criteria (EARS)

1. THE `ApiError` class SHALL be an instance of `Error` carrying a numeric `status`. [A]
2. WHEN Markdown containing a `<script>` tag, an event-handler attribute, or a `javascript:`
   URL is rendered, THE sanitized output SHALL contain none of them. [A]
3. WHEN Markdown containing safe inline HTML is rendered, THE output SHALL preserve it. [A]
4. WHEN `OPENAI_API_KEY` is unset, `aiService.isAvailable()` SHALL return `false`; WHEN set,
   `true`. [A]
5. WHEN the AI provider rejects `response_format: json_object`, THE service SHALL retry once
   without JSON mode before failing. [A]
6. WHEN the AI provider returns items for some but not all requested ids, THE service SHALL
   return only the valid, well-formed entries — one bad item SHALL NOT fail the whole
   batch. [A]
7. IF the AI provider responds 401, 429, or with a connection error, THEN THE service SHALL
   raise a user-safe `ApiError` with no upstream stack trace or key fragment. [A]
8. WHEN `definePresetSet` is called twice with the same set name, THE registry SHALL throw
   (catches accidental double registration). [A]
9. WHEN two different preset sets are registered, THEIR ids SHALL be independent namespaces —
   no cross-set id collisions. [A]
10. WHEN a request body fails its `zod` schema, `parseBody` SHALL throw `ApiError(400, ...)`
    using the schema's own message, never a generic/hand-rolled one. [A]

## Notes

- `presets.js` shipped with zero preset sets registered — stage 3 registers `deck-theme`,
  stage 4 will register `document-style`, each at its own app's module load time.
- Coverage: 100% line/branch/function on every file in this stage per `npm test`'s coverage
  report, maintained since.
