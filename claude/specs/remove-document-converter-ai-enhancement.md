# Remove AI enhancement from Document Converter (spec)

Post-v1 (`claude/ROADMAP.md`). Removes `improve`/`expand` AI rewriting from the Document
Converter app entirely. Slide Deck's AI enhancement (`improve`/`expand`/`notes`) is untouched
— this is scoped to Document Converter only, per explicit decision on this point.

## 1. Motivation

Document Converter's input is Markdown the user already wrote or generated — plausibly already
passed through an AI once — and the edit step already gives them a plain textarea to change
anything by hand. A second AI rewrite pass on top adds a third-party network dependency, a
consent/data-flow story to keep documenting, an abuse surface (`/enhance` has no auth, only a
per-IP rate limit), and UI complexity (this thread's earlier section-scoping proposal), for a
feature that duplicates something the user can already do by typing. Customization stays scoped
to what Document Converter is actually differentiated on: style presets and (per Slide Deck's
`PaletteSwitcher`) themeing — not AI rewriting.

This directly supersedes the section-scoped-enhancement idea explored earlier in this session
(discarded, not built) — moot once there's no enhancement left to scope.

## 2. Scope

**Removed, Document Converter only:**

- `POST /api/documents/enhance` — the route, its schema, `MODE_INSTRUCTIONS`/`systemPromptFor`.
- `EnhanceControls` usage in `EditExportStep.jsx`, and all enhance/revert state
  (`original`, `enhanceBusy`) in that component and in `DocumentConverterApp.jsx`
  (`handleEnhance`, `handleRevert`).
- `enhanceDocument()` from `client/src/apps/documentConverter/api.js`.
- The `enhancementAvailable` fetch/state in `DocumentConverterApp.jsx` — with no enhance UI
  left to gate, it has nothing to control.
- All Document-Converter-specific enhance tests (server + client, enumerated in §5).

**Explicitly kept, unchanged:**

- `server/shared/aiService.js` and `GET /api/health`'s `enhancementAvailable` field — Slide
  Deck still uses both.
- `client/src/shared/EnhanceControls.jsx` — still used by Slide Deck's `EditExportStep.jsx`.
  Not deleted; Document Converter just stops importing it.
- Everything about Slide Deck: its `/enhance` route, modes, UI, tests, docs.
- `OPENAI_*` env vars — still required for Slide Deck's enhancement.
- Document Converter's style presets (`formal-report`/`compact-outline`), export formats,
  upload/render — none of this changes.

## 3. API contract after removal

`/api/documents/*` drops to three routes:

| Method | Endpoint  | Body                                                                            | Returns                                              |
| ------ | --------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| POST   | `/upload` | multipart `file` (`.md`, ≤5MB)                                                  | `{ "markdown": "..." }`                              |
| POST   | `/render` | `{ "markdown": "..." }`                                                         | `{ "html": "..." }` — full-document sanitized render |
| POST   | `/export` | `{ "markdown": "...", "format": "html"\|"docx"\|"pdf", "stylePreset": string }` | file download                                        |

`/enhance` is gone, not deprecated/stubbed — a request to it should 404 like any other
undefined route, not a soft-disabled 503 (that's what `enhancementAvailable: false` already
means for a _configured-off_ provider; this is "the feature doesn't exist," a different case).

## 4. Client changes

- `DocumentConverterApp.jsx`: delete the `/api/health` effect and `enhancementAvailable` state;
  delete `handleEnhance`/`handleRevert`; stop passing `onEnhance`/`onRevert`/
  `enhancementAvailable` to `EditExportStep`.
- `EditExportStep.jsx`: delete the `EnhanceControls` import/usage, the "AI enhancement is
  unavailable" fallback paragraph (nothing left to be unavailable), `original`/`enhanceBusy`
  state, `handleEnhance`/`revertAll`. `onMarkdownChange`/`onBlurRerender` (manual editing) and
  export stay exactly as they are.
- `api.js`: delete `enhanceDocument()`.
- No change to `DocumentPreview.jsx`, `StylePresetSelector`, or the format/style steps.

## 5. Test impact

**Delete outright:**

- `server/tests/documentConverter.api.test.js`: the 5 `/enhance`-specific tests (mode-400,
  503-no-provider, success rewrite, unusable-output fallback) — EARS 7–10 from the original
  spec no longer apply.
- `client/src/apps/documentConverter/EditExportStep.test.jsx`: the revert test.
- `client/src/apps/documentConverter/DocumentConverterApp.test.jsx`: the enhance/revert test
  (EARS 10 there).

**Rewrite (test survives, mechanism changes):**

- `documentConverter.api.test.js`'s "document API errors never leak a stack trace" test
  currently exercises this via a malformed `/enhance` body (`{ markdown: 42, mode: 'improve' }`)
  — switch it to a malformed `/export` body (e.g. `{ markdown: 42, format: 'html',
stylePreset: 'formal-report' }`), since that's the cheapest remaining route with `zod`
  validation to trigger the same 400 path.
- `EditExportStep.test.jsx`'s setup `props` currently include `onEnhance`/`onRevert`/
  `enhancementAvailable` — drop them; its "unavailable notice" test goes with §2's removed
  fallback paragraph.

**Unchanged:** `documentConverter.rateLimit.test.js` already only exercises `/render` and
`/export` — no edit needed. `EnhanceControls.test.jsx` (shared component test) is untouched;
it's exercised via Slide Deck now, not Document Converter.

## 6. Docs to update

- **`README.md`**: Document Converter's feature bullet list drops "AI enhancement
  (improve/expand...)"; its API table drops the `/enhance` row; the "AI data flow" paragraph
  narrows to Slide Deck only; `Requirements` narrows "an API key... if you want AI enhancement"
  to apply to Slide Deck only; test-count sentences updated after the test deletions in §5.
- **`RUNBOOK.md`**: the 429/troubleshooting note "each app's `/enhance` and `/export` share a
  per-IP limit" becomes "Slide Deck's `/enhance` and `/export`, and Document Converter's
  `/export`, share..."; "Switch AI provider" stays as-is (still true, just Slide-Deck-scoped
  now — worth a one-line note saying so).
- **`claude/PROJECT_PLAN.md`** (living architecture doc, not the historical §11/§12 which stay
  frozen per their own headers):
  - §4 Document Converter table: drop the `/enhance` row.
  - §7 AI Enhancement: state Slide Deck only; Document Converter no longer calls `aiService`.
  - §9 Security Requirements: "Rate limit both apps' enhance and export endpoints" →
    Slide Deck's enhance+export, Document Converter's export.
- **`claude/specs/document-converter.md`**: add a short dated note at the top pointing to this
  spec — the file's own §5/§6/§10 (AI enhancement sections/EARS) become historical-as-built,
  not current contract; not rewritten in place, since it's the as-built record for stage 4.
- **`claude/specs/stages/04-document-converter.md`**: append a dated follow-up section (same
  pattern as its existing "Bugs found reviewing against real-world Markdown" addendum) noting
  AI enhancement was removed post-v1, linking here — original EARS 7–10/16/18 left in place as
  history of what stage 4 actually shipped, not deleted.

## 7. Acceptance criteria (EARS)

Verification: **[A]** automated (`node:test`/Vitest), **[M]** manual.

1. `POST /api/documents/enhance` SHALL no longer exist (404, not 503/501). [A]
2. `/api/documents/*` SHALL still expose exactly `/upload`, `/render`, `/export`, unchanged in
   request/response shape from today. [A — existing non-enhance tests continue to pass]
3. THE Document Converter edit step SHALL show no enhance controls, no "unavailable" notice,
   and no revert control — the textarea and export button are the only controls besides the
   back link. [A/M]
4. Manual editing (textarea change + blur re-render) SHALL be unaffected. [A — existing test
   continues to pass unmodified]
5. `GET /api/health`'s `enhancementAvailable` field SHALL be unchanged in shape and SHALL still
   reflect Slide Deck's provider configuration. [A]
6. Slide Deck's `/enhance` route, modes, UI, and tests SHALL be unaffected by this change. [A —
   full existing Slide Deck suite continues to pass unmodified]
7. No reference to Document Converter AI enhancement SHALL remain in `README.md`'s feature
   list, API table, or "AI data flow" paragraph. [M — doc read-through]
8. `npm test`/`npm run lint` SHALL be green after the removal, with no `enhanceDocument`,
   `handleEnhance`, or `EnhanceControls` references left anywhere under
   `client/src/apps/documentConverter/` or `server/apps/documentConverter/`. [A]

## 8. Out of scope

- Removing `aiService.js`, `EnhanceControls.jsx`, or any Slide Deck code — all still live.
- Removing `OPENAI_*` env vars or the AI-data-flow disclosure entirely — still true for Slide
  Deck, so the disclosure narrows rather than disappears.
- Any change to Document Converter's style presets, export formats, or upload/render pipeline.
