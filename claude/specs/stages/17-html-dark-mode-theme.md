# Stage 17 — HTML export: dark mode & background theme

**Status:** 🚧 Built on `feature/html-dark-mode-theme`, awaiting review before merge (per
`AGENTS.md`: stop and check in at the end of each stage; user explicitly authorized building
ahead with judgment calls on this stage's open questions, to be reviewed after the fact rather
than confirmed one-by-one beforehand).

## Summary

Stage A of four for the HTML-output styling work (`claude/ROADMAP.md` candidate area — HTML's
own styling options, deferred by `document-style-options-pdf-docx.md` §1 as a future "Part 2").
Two parts: bring `format: "html"` up to light-mode parity with PDF's existing palette/code-block/
table/header-styling options (it currently has none of them — a gap the source requirements doc
assumed didn't exist), then add dark-surface palette tokens and a `backgroundTheme` control
(Light/Dark/Sepia/System-auto/Transparent) on top.

This is a post-v1 ROADMAP-area item, not part of `PROJECT_PLAN.md` §11's original build order —
numbered 17 to continue this directory's delivery log sequentially after stage 16.

**Full implementation spec:**
[`claude/specs/html-dark-mode-theme.md`](../html-dark-mode-theme.md). This doc tracks delivery
status only; keep it in sync with the source spec if either changes.

## Acceptance criteria (EARS)

Copied from `claude/specs/html-dark-mode-theme.md` §10 — see that file for full context per
criterion. 13 criteria total, grouped: parity prerequisite (1–3), dark tokens & theme (4–9),
client (10–13).

## Open questions for review

See `claude/specs/html-dark-mode-theme.md` §12 — the HTML default-appearance change from the
parity prerequisite (§2.1), proposed dark-neutral fallback colors (§3.1), `sepia`'s unspecified
hex pair, and the dark body-ink inference all need explicit sign-off before/at implementation.

## Delivered (2026-08-13)

Everything in the spec, as scoped, with every §12 open question resolved by assumption rather
than left blocking — see "Assumptions made" below for the list to review.

**Server** (`server/apps/documentConverter/exportService.js`):

- `document-palette`'s 10 entries each grew `accentDark`/`accentSoftDark`/`softText`/
  `softTextDark`, reproducing `claude/specs/all-palettes-light-dark.html`'s values verbatim.
- `renderDocumentDocument` replaced by `renderStandaloneHtmlDocument(markdown, styleOptions)`,
  sharing `resolvePrintStyle`/`headingStyleCss` with PDF's `renderPrintDocument` — `format:
"html"` now resolves `colorPalette`/`headingStyle`/`codeBlockStyle`/`tableStyle` the same way
  PDF already did, plus `backgroundTheme` resolution (`resolveSurfaceTokens`/`backgroundTokens`/
  `tableInkColor`/`tableHeaderBg`/`codeBlockBackgroundColor` helpers).
- `system-auto` emits a light `:root` plus a `@media (prefers-color-scheme: dark)` block
  re-declaring the dark token set — no client-side JS.
- `routes.js`: `PRESET_STYLE_FIELDS` (`fontPreset`/`colorPalette`/`headingStyle`/
  `codeBlockStyle`/`tableStyle`) now required for every format; `pageBreakOnH1` stays
  docx/pdf-only; `backgroundTheme` is html-only. `/export`'s handler builds one `styleOptions`
  object for every format instead of special-casing html first.
- `renderPrintDocument`/`exportPdf`/`docxBuilder.js` untouched — confirmed by a dedicated
  isolation test and a live regression check (PDF/`.docx` export via curl, unaffected).

**Client:**

- `BackgroundThemeSelector.jsx` (new) — same radiogroup pattern as the other style selectors.
- `StyleOptionsPanel.jsx`: Font/Palette/Code Block/Table Style/Header Styling show for every
  `outputType` now; Page Breaks stays gated to `showPrintOptions`; a new Theme section is the
  converse (shows only when `!showPrintOptions`, i.e. html).
- `DocumentConverterApp.jsx`/`StyleStep.jsx`/`EditExportStep.jsx`/`DocumentPreview.jsx`/`api.js`
  — `backgroundTheme` state threaded end-to-end; `api.js`'s `exportDocument` now sends the five
  preset fields for every format and picks `pageBreakOnH1` vs `backgroundTheme` by format.
- `index.css` — the PDF/Word-only `:not([data-output-type='html'])` gate on palette/font/
  heading-style/link/pre/table rules became `[data-color-palette]`-style presence selectors
  (same specificity boost, no longer an html-exclusion); a new
  `[data-output-type='html'][data-background-theme='dark']` block overrides body background/ink
  and each palette's custom properties to their dark variants, plus dark-safe fallbacks for
  `codeBlockStyle: 'grey'`/`tableStyle: 'black'`/`'palette-header'`.

**Tests:** 169 server (was 158: +11) + 143 client (was 136: +7, incl. a new
`BackgroundThemeSelector.test.jsx`), all green; `npm run lint` clean after extracting
`codeBlockBackgroundColor()` to resolve a `sonarjs/no-nested-conditional` flag on the original
inline nested ternary.

**Manual verification:** live-browser pass via headless-Chrome Puppeteer driving the real dev
server (`npm run dev`) end-to-end — input → output (HTML) → style (Teal palette + Dark theme) →
edit → export. Confirmed: the live style-step preview's computed background/`--doc-accent`
matched the dark surface (`rgb(25, 24, 29)`) and Teal's `accentDark` (`#12949e`) exactly;
capturing the exported HTML directly from the running server's `/export` response (Puppeteer's
blob-download interception proved unreliable headlessly for this app's `URL.createObjectURL`
download flow, so verified via the real HTTP response instead — same server code path either
way) and rendering it standalone confirmed every computed style matched the expected dark-teal
values (body/link/code-block/table background and text colors all exact-matched the resolved
hex tokens); no `<script>`/`<link>`/external URLs in the export. Also curl-verified PDF/`.docx`
exports still succeed unchanged and that `format: "html"` without `backgroundTheme` correctly
400s. Screenshots taken to a scratch temp directory outside the repo, not committed.

### Assumptions made (§12's open questions, resolved rather than left blocking)

- **§2.1 (default-appearance change):** accepted as recommended — HTML's default export now
  shows palette-tinted code blocks/tables/links instead of the old hardcoded grey/black/
  unstyled look. This is a visible diff from before this stage; flag if it should be reverted
  to preserve the old look via different default field values.
- **§3.1 (dark-neutral fallbacks):** used the proposed placeholders as-is —
  `NEUTRAL_GREY_DARK = '#2A2930'` (dark counterpart of the fixed code-block grey) and
  `TABLE_INK_DARK = '#F3F1F6'` (dark counterpart of the fixed table black). Not contrast-verified
  the way the palette-driven tokens are.
- **Narrower than §3.1 proposed:** kept the **light**-theme table ink for `tableStyle`
  `black`/`palette-header` identical to PDF's existing `#1a1a1a` (`NEUTRAL_BLACK`) rather than
  switching it to the spec's proposed `#1F2933` — avoids an unrequested light-mode visual diff
  between HTML and PDF; only the dark-theme counterpart (`TABLE_INK_DARK`) is new.
- **§4 (sepia hex):** used the proposed placeholder (`#F4ECD8` background / `#3B2F1E` ink) as-is
  — a guess, not a designed value.
- **§3.2 (dark body ink):** used the proposed inference — `BODY_INK_DARK = '#F3F1F6'`, same
  value as the table header's dark ink.
- **Not in the source spec's token list, added anyway:** extended dark-theme handling to
  blockquotes and the footnotes section (fixed light colors otherwise would render a bright box
  on a near-black page) — blockquote background/border reuse `NEUTRAL_GREY_DARK`, text uses
  `BODY_INK_DARK`; footnote border/text get their own muted dark-appropriate values. Not spec'd,
  done to avoid shipping an obviously broken dark theme.
- **`document-style`'s `headingFont`/`bodyFont` fields:** originally left in place as vestigial
  (unused by any exporter, kept only because `lineHeight`/`margin` share the same preset entries)
  — removed entirely in the follow-up round below after review flagged them as dead code that
  should be deleted, not kept around looking live.

Review these against the live app/exported files and flag anything to change — none are
irreversible, all are isolated to constants/CSS values called out above.

### Follow-up round (2026-08-13): review feedback

Four issues raised after seeing the panel live, all fixed the same session:

- **`document-style`'s `headingFont`/`bodyFont` removed entirely**, not just left unused —
  confirmed via `docxBuilder.js`/`markdownAst.js` that nothing reads them (font has come
  exclusively from `document-font` since `document-style-options-pdf-docx.md` §2.3's PDF/`.docx`
  decoupling; stage 17 brought HTML to the same parity). `exportService.js`'s four preset entries
  now carry only `lineHeight`/`margin`; the client's dead `font-family` declarations in
  `index.css`'s `[data-style-preset='...']` rules (always losing to the higher-specificity
  `[data-font-preset]` rules — the actual cause of "Document Style doesn't change the font")
  were removed too, along with the two server tests that asserted the old shape.
- **"Theme" moved** — was appended after Header Styling/Page Breaks, now renders right after
  "Document Style" (before "Font"), in both the component and its order-asserting test.
- **`BackgroundThemeSelector` styling fixed** — `.background-theme-selector` was never added to
  `index.css`'s shared selector groups the other title/description-card selectors
  (`.heading-style-selector` etc.) use, so its buttons fell back to bare default `<button>`
  styling. Added to all five grouped rules (layout, hover-text-color fix, selected state,
  description-span color) — now visually identical to every other section's cards.
- **Sepia/system-auto weren't updating the live preview** — a real gap, not a false alarm: the
  dark-mode CSS block only ever handled `[data-background-theme='dark']`; sepia and system-auto
  had no preview CSS at all (the server-rendered export was always correct, since
  `renderStandaloneHtmlDocument` handles all five values — this was purely a missing preview
  rule). Added `[data-background-theme='sepia']` (background/ink matching `SEPIA_BG`/`SEPIA_INK`
  exactly) and a `@media (prefers-color-scheme: dark)`-gated block for `system-auto`, duplicating
  the dark block's rules under the real media feature rather than a data-attribute (there's no
  other way for a live preview to react to actual OS preference) — also added `transparent`
  while in there, same class of gap even though not explicitly reported.

Verified via a second headless-Chrome Puppeteer pass: section order now
Document Style → Theme → Font → Palette → Code Block → Table Style → Header Styling; switching
"Manuscript" changes computed `line-height` (32px) but not `font-family` (stays
`system-ui, ...`); Theme's button computed style (border/background/display/min-width) now
exact-matches Code Block's; Sepia sets computed background/color to `rgb(244, 236, 216)`/
`rgb(59, 47, 30)`; System auto correctly tracks `page.emulateMediaFeatures` toggling between
emulated light and dark OS preference (`rgb(255, 255, 255)` → `rgb(25, 24, 29)`), with no
JS involved on either side. `npm test`: 170 server (+1 net: +2 new, -1 removed) + 143 client
(unchanged count, tests rewritten), all green; `npm run lint` clean.

**Second follow-up, same day:** one more gap reported after the round above —
`blockquote`/`.footnotes` still showed their fixed light styling (`#f9fafb` background etc.,
shared with Slide Deck's preview) regardless of `backgroundTheme`, even though
`renderStandaloneHtmlDocument` already darkened both in the actual export (§ "Not in the source
spec's token list, added anyway" above). The live-preview CSS for these two elements was simply
never given a dark-mode override — added
`.document-preview[data-output-type='html'][data-background-theme='dark'] blockquote`/`.footnotes`
(plus the matching `system-auto` media-query pair), values identical to the server's
`NEUTRAL_GREY_DARK`/`BODY_INK_DARK`/`#3a3940` locals. Verified via Puppeteer: blockquote
background/color/border-left now read `rgb(42, 41, 48)` / `rgb(243, 241, 246)` /
`rgb(58, 57, 64)`, footnotes color/border-top `rgb(199, 197, 204)` / `rgb(58, 57, 64)` — exact
matches. CSS-only change, no new tests (same as the sepia/system-auto fix above — computed-style
assertions for this class of bug live in the manual Puppeteer pass, not the unit suite).
`npm test` unchanged at 170 + 143; `npm run lint` clean.
