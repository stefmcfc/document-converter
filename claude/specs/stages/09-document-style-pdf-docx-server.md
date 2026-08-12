# Stage 9 — Document style options (Part 1: PDF/Word), server

**Status:** ✅ Done. Built on `feature/document-style-options-pdf-docx`; ready for review
before stage 10 (client) starts (per `AGENTS.md`: stop and check in between stages).

## Summary

Server half of `claude/specs/document-style-options-pdf-docx.md`: the two new preset sets
(`document-font`, `document-palette`), the PDF-only `renderPrintDocument` renderer, the
`.docx` builder's palette/heading-style/page-break support, and `/api/documents/export`'s
conditional validation. `format: "html"` is untouched by this stage — see the spec §1/§3.

This is a post-v1 ROADMAP item (`claude/ROADMAP.md`), not part of `PROJECT_PLAN.md` §11's
original build order — numbered 9 here purely to continue this directory's delivery log
sequentially, per the note added to `README.md`.

**Full implementation spec:**
[`claude/specs/document-style-options-pdf-docx.md`](../document-style-options-pdf-docx.md).
This doc tracks delivery status only; keep it in sync with the source spec if either changes.

## Planned delivery

- `server/apps/documentConverter/exportService.js` — register `document-font` and
  `document-palette` preset sets; add `renderPrintDocument(markdown, styleOptions)`; rewrite
  `exportPdf` to call it instead of `renderDocumentDocument`; rewrite `exportDocx` to resolve
  and pass the full `styleOptions` shape.
- `server/apps/documentConverter/docxBuilder.js` — `buildDocx` takes `styleOptions` instead of
  a single preset; single-font resolution; explicit hyperlink color/underline (drop the
  `Hyperlink` named style); `headingStyle`-driven run color/paragraph shading/border;
  `pageBreakBefore` on non-first `h1` paragraphs when `pageBreakOnH1` is true; code-block
  paragraph shading from `accentSoft`.
- `server/apps/documentConverter/routes.js` — `exportSchema` grows `fontPreset`/
  `colorPalette`/`headingStyle`/`pageBreakOnH1`, required only when `format` is `docx`/`pdf`
  (`zod` `.superRefine`).
- No change to `markdownAst.js`, `markdown.js`, `presets.js`, or anything HTML-format-shaped.
- Server tests alongside each change (docx XML assertions per the existing `.docx` test
  pattern — unzip and read `word/document.xml`, per stage 4's approach).

## Acceptance criteria (EARS)

Copied from `claude/specs/document-style-options-pdf-docx.md` §9 — see that file for full
context per criterion.

### Data model & validation

1. THE server SHALL expose `document-font` (≥4 entries) and `document-palette` (exactly 10
   entries, matching `accent-palette-switcher.md` §2's hex values) via `presets.listPresets`. [A]
2. IF `format` is `"docx"` or `"pdf"` and any of the four new fields is missing/invalid, THEN
   `/export` SHALL respond 400 with the standard `{ error }` shape. [A]
3. WHEN `format` is `"html"`, THE server SHALL NOT require the four new fields, and SHALL
   produce byte-for-byte the same output as before this stage for the same
   `markdown`/`stylePreset`. [A]

### PDF

4. WHEN a PDF is exported, THE page background SHALL be white regardless of `colorPalette`/
   `headingStyle`. [M]
5. WHEN `headingStyle` is `coloured`/`shaded`/`lined`, headings SHALL show the selected
   palette's colors per the spec §2.4's table; `plain` SHALL render identically to today. [M]
6. WHEN `pageBreakOnH1` is true, THE PDF SHALL start a new page at every `h1` except the
   first. [M]
7. Links (including footnote references/backlinks) SHALL render in the palette's `accent`
   color, underlined. [M]
8. Fenced code blocks SHALL use `accentSoft` background; tables SHALL use `accent` borders,
   `accentSoft` header background, `accent` text throughout. [M]
9. WHERE `colorPalette` is `default`, `headingStyle` is `plain`, `pageBreakOnH1` is `false`,
   THE PDF SHALL render identically to before this stage. [A/M]

### `.docx`

10. WHEN `headingStyle` is `coloured`/`shaded`/`lined`, the generated `.docx` XML SHALL show
    the corresponding run color / paragraph shading / paragraph border. [A]
11. WHEN `pageBreakOnH1` is true, every `h1` paragraph except the first SHALL have
    `pageBreakBefore` set. [A]
12. Hyperlink runs SHALL carry the palette's `accent` color and an underline, not Word's
    default theme-driven hyperlink style. [A]
13. A Markdown table exported as `.docx` SHALL still degrade to flattened plain-text
    paragraphs — this stage SHALL NOT throw or change that existing behavior. [A]

## Open questions for review

- Exact `docx` API shape for shading/border (`ShadingType`/`BorderStyle` constants) — not
  pinned down in the spec, resolved at implementation time against the installed `docx`
  package's actual API.
- Thin border width for `lined` heading style — no specific point size chosen yet; pick
  something visually consistent with `pre`/table borders at implementation time.

## Delivered (2026-08-11)

Everything in "Planned delivery" above, as specced, plus one addition folded into the spec
before building it (§4 originally omitted code-block shading for `.docx` even though §2.2
already promised it for both PDF and `.docx` — added `codeParagraph` shading and a matching
spec bullet before implementation, rather than let the two drift apart).

- 18 new/updated server tests across `documentConverter.docxBuilder.test.js` (hyperlink
  color/underline, all 4 `headingStyle` values' XML shape, `pageBreakOnH1` true/false, code
  block shading, table-still-degrades regression) and `documentConverter.exportService.test.js`
  (preset registration counts/values incl. the `document-palette` `default.accentSoft`
  deviation from `palettes.js`, `renderPrintDocument`'s white-background invariant, CSS custom
  properties, conditional page-break CSS, and confirmation `renderDocumentDocument`/`format:
"html"` carries none of the new custom properties). Plus 5 new
  `documentConverter.api.test.js` cases (conditional 400s, `format: "html"` still works without
  the new fields). `npm test`: 142 server (was 124) + 90 client (unchanged, no client work in
  this stage), all green; `npm run lint` clean after extracting `listParagraphs()` out of
  `buildDocx()` to bring its cognitive-complexity score back under the sonarjs threshold.
- Manually exercised all 4 `headingStyle` values × a representative palette through
  `exportDocx`/`exportPdf` directly (bypassing the client, which doesn't exist until stage 10)
  — no runtime errors across any combination, `.docx` buffers all produced valid zip signatures.
  Read the generated PDF back (purple palette, `shaded` heading style, `pageBreakOnH1` off) to
  confirm visually: white page background, full-content-width shaded heading band, purple table
  borders/header background/text throughout, underlined purple link, purple-tinted code block
  background, inline `code` span correctly left unstyled. Matches spec §2.2/§2.4 exactly.
- Branch note: this stage was originally started on `feature/remove-document-converter-ai-
enhancement` (a different, already-complete, unmerged feature) by mistake — caught before
  anything was committed and moved to its own `feature/document-style-options-pdf-docx` branch,
  carrying the uncommitted working-tree changes across cleanly.

No deviations from the spec beyond the code-block-shading addition above. Open items from the
spec's "Open questions for review" resolved during implementation, not left open: `docx`
API shapes confirmed against the installed package's own `.d.ts` (`BorderStyle.SINGLE`,
`ShadingType.CLEAR`, `IBorderOptions`/`IShadingAttributesProperties`); heading-border width set
to 6 (eighths of a point, ~0.75pt) — thin, consistent with the other hairline rules already in
use.

Not yet done (tracked in stage 10, per that stage's "Follow-up" section): client UI, manual
cross-browser/cross-Word-version verification, `README.md` updates, `claude/ROADMAP.md` tick.
