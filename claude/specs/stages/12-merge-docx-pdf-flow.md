# Stage 12 — Document Converter: merge the Word/PDF flow

**Status:** ✅ Done. Built on `feature/merge-docx-pdf-flow` (its own branch — distinct from
stages 9–11's `feature/document-style-options-pdf-docx`).

## Summary

Defers the Word-vs-PDF choice from step 2 to the download click in step 4, since every step
in between already treats the two formats identically (`claude/specs/document-style-options-
pdf-docx.md`, stages 9–10). Server/API untouched — `format` stays the same 3-value enum on
`/api/documents/export`. Post-v1 `claude/ROADMAP.md` work, numbered sequentially per
`claude/specs/stages/README.md`'s note on stages 9+.

**Full implementation spec:**
[`claude/specs/document-converter-merge-docx-pdf-flow.md`](../document-converter-merge-docx-pdf-flow.md).

## Planned delivery

- `client/src/apps/documentConverter/DocumentConverterApp.jsx` — `format` state →
  `outputType`, `handleExport(concreteFormat)`, route path `/format` → `/output`.
- `client/src/apps/documentConverter/FormatStep.jsx` → `OutputStep.jsx` — two-choice content.
- `client/src/apps/documentConverter/StyleStep.jsx` — `showPrintOptions` keyed off
  `outputType === 'document'`.
- `client/src/apps/documentConverter/DocumentPreview.jsx` — `format` prop → `outputType`,
  `data-format` → `data-output-type`.
- `client/src/index.css` — selector rename (mechanical, no logic change).
- `client/src/apps/documentConverter/EditExportStep.jsx` — two download buttons
  (PDF/Word) when `outputType === 'document'`, shared busy state, updated summary/back-link
  copy.
- Test files renamed/updated alongside each component above.
- No server changes expected.

## Acceptance criteria (EARS)

Copied from `claude/specs/document-converter-merge-docx-pdf-flow.md` §8 — see that file for
full context per criterion.

1. Output step offers exactly two choices, "Document" and "HTML". [A]
2. `outputType: "document"` → style step shows the same print-style controls as today. [A]
3. `outputType: "html"` → style step shows only the style-preset picker, unchanged. [A]
4. `outputType: "document"` → edit+export step offers two independent download buttons. [A/M]
5. `outputType: "html"` → edit+export step offers exactly one HTML download button. [A/M]
6. One document-format download in flight disables the other (and itself). [A]
7. `/api/documents/export` contract unchanged — existing server tests pass unmodified. [A]
8. Live preview keeps showing PDF/Word-style CSS whenever `outputType` is `"document"`. [M]
9. Browser back/forward and in-app back links work through the renamed `/output` route. [M]

## Delivered (2026-08-12)

Everything in "Planned delivery" above, as specced, no deviations.

- Confirmed server-side EARS 7 by construction: `server/apps/documentConverter/*` and
  `client/src/apps/documentConverter/api.js` were not touched at all — `npm test`'s server
  suite stayed at exactly 148 tests, unchanged, before and after this stage.
- Client: `FormatStep.jsx`/`.test.jsx` deleted, replaced by `OutputStep.jsx`/`.test.jsx` (2-way
  choice). `DocumentConverterApp.jsx`'s `format` state → `outputType`, `handleExport` now
  takes the concrete format as a parameter instead of reading it from state — no state
  anywhere tracks "which format will download," by design. `StyleStep.jsx`'s
  `showPrintOptions` now keys off `outputType === 'document'`. `DocumentPreview.jsx`'s `format`
  prop/`data-format` attribute → `outputType`/`data-output-type`; `client/src/index.css`'s 46
  `[data-format='html']` selectors mechanically renamed to `[data-output-type='html']` — no
  logic change, confirmed by the fact none of them ever keyed off `'docx'` vs `'pdf'`
  differently. `EditExportStep.jsx` now renders one or two buttons from a small
  `FORMAT_BUTTONS` table keyed by `outputType`, sharing one `exportingFormat` busy-state so a
  click on either PDF or Word disables both until it resolves.
- 8 client test files touched/added (`OutputStep.test.jsx` new, `DocumentPreview.test.jsx`,
  `StyleStep.test.jsx`, `EditExportStep.test.jsx`, `DocumentConverterApp.test.jsx` updated).
  Net client test count: 132 (was 130) — `FormatStep.test.jsx`'s 2 tests removed,
  `OutputStep.test.jsx`'s 2 added, `EditExportStep.test.jsx` grew from 5 to 8 covering the new
  two-button/shared-busy-state behavior. `npm run lint` clean throughout.
- `README.md`/`RUNBOOK.md` updated: the Document Converter feature-list step-flow bullet, the
  shared app-flow-and-navigation QA checklist (now explains Slide Deck's "format" step vs
  Document Converter's "output" step by name), and the Document Converter export QA checklist
  (now explicitly calls out downloading both PDF and Word from one edit+export visit).
- Manual verification against the real dev server, driven with Puppeteer end-to-end:
  intercepted the real `/api/documents/export` network requests from a live click-through (not
  mocked) and confirmed **two separate requests fired from the same edit+export page visit,
  with no back-navigation in between** — one `format: "pdf"`, one `format: "docx"`, both
  carrying identical style options (`colorPalette: "purple"`, `headingStyle: "shaded"`) — the
  literal behavior this stage exists to deliver. Screenshots confirmed both buttons render
  side-by-side for the Document output type and exactly one button for HTML, the style step
  shows print-style controls by default (no radio click needed, since "Document" is the
  default `outputType`) and hides them for HTML, and browser back navigation correctly walks
  back through the renamed `/output` route.
  - **Environment note, not a product issue:** the dev-server Vite instance bound to
    `[::1]:5173` (IPv6-only) this session, which this sandboxed environment's network layer
    rejected (`EACCES` on connect, confirmed via both `curl` and Node's own `http` client, and
    independently via PowerShell's `Invoke-WebRequest`). Worked around by launching Vite
    directly with `--host 127.0.0.1` for the verification session only — no project config
    changed, since `npm run dev`'s normal binding behavior isn't something this stage touched
    or is responsible for.

No deviations from the spec.
