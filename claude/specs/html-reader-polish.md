# HTML export — reader-experience polish (spec)

Stage C of the four-part HTML styling-options work (`html-dark-mode-theme.md` §"Staging note").
Builds on Stage A (`renderStandaloneHtmlDocument`, palette dark tokens) and Stage B (`outputMode`,
`cssDelivery`, fragment scoping) — read both first.

Covers the source doc's "New (HTML only)" items 5, 8, 9, 12 (link state styling, responsive/
mobile behavior, HTML sanitization, font loading strategy). Unlike Stages A/B, **none of these
need a new API field** — they're baseline rendering improvements applied to every HTML export,
same way `img { max-width: 100%; }` already is today. No client UI changes either.

Grounding for why "responsive" matters here specifically: the source doc's own "Resolved:
desktop-only scope" section draws a hard line — the converter _app's_ editing UI stays desktop-
only, but a generated HTML _document_ may be embedded in a docs site, emailed, or opened on a
phone by someone who never touched the desktop app. §2 below is about the exported document, not
the app.

## 1. Link state styling

Extends the `a { color: var(--doc-accent); text-decoration: underline; }` rule (present since
`document-style-options-pdf-docx.md`, carried into HTML by Stage A §2) with `:hover`/`:visited`,
reusing tokens rather than authoring two more per-palette hex values on top of Stage A's four:

```css
a {
  color: var(--doc-accent);
  text-decoration: underline;
}
a:hover {
  color: var(--doc-accent-hover);
}
a:visited {
  color: var(--doc-soft-text);
}
```

- **`--doc-accent-hover`** — derived, not authored: the same "~15% darker" transform the app
  chrome already uses for its own accent hover (`client/src/shared/palettes.js`'s `hoverColor()`),
  ported server-side (`exportService.js` has no equivalent helper today; add one rather than
  duplicating the client's — or share one utility if the module boundary allows, since both are
  pure hex-math with no framework dependency).
- **`--doc-soft-text`** — reuses Stage A's `softText`/`softTextDark` tokens (already
  contrast-verified, already resolved per `backgroundTheme`) rather than adding a fifth pair of
  authored per-palette fields just for visited links. A muted-but-legible accent variant is
  exactly what a visited-link color wants anyway.
- No `:focus-visible` change — the browser default outline is untouched; not in the source doc's
  list, no reason to touch it.
- Applies in both `outputMode` values, all `cssDelivery` values (`inline` bakes hover/visited into
  literal `style` attributes... except `:hover`/`:visited` are pseudo-classes an inline `style`
  attribute _cannot_ express — see §4's `inline`-delivery caveat).

## 2. Responsive / mobile behavior

Baseline CSS added to every `style-block`/`custom-properties-only` HTML export (§4 covers the
`inline`-delivery gap) — not a user-selectable field. Three concrete additions:

- **Narrow-viewport scaling:**
  ```css
  @media (max-width: 640px) {
    body {
      padding: 1rem;
      font-size: 15px;
    }
  }
  ```
  Applied at the `body` (standalone) or `.md-content` (fragment) scope, same `scopePrefix`
  mechanism `html-output-structure.md` §3 already introduces.
- **Wide tables:** `table { display: block; overflow-x: auto; }` — a `display: block` table can
  scroll horizontally via `overflow-x` directly, with **no wrapper element needed** (avoids the
  DOM-transform complexity `html-output-structure.md` §5 took on for heading-level shifting; this
  is CSS-only). `th`/`td` keep their existing rules; `border-collapse: collapse` still applies
  since it's inherited from the table's own existing rule, unaffected by `display: block`.
- **Images:** `img { max-width: 100%; }` already exists in today's template — kept as-is, already
  responsive-correct, called out here only so this spec's "responsive" scope is explicit about
  what's new (§2's two bullets above) vs already covered.

## 3. HTML sanitization — already satisfied, no new work

The source doc's item 9 ("strip/allow-list raw HTML embedded in the markdown source before it
reaches a browser") describes a mechanism that **already exists**: `server/shared/markdown.js`
runs DOMPurify over all Markdown-derived HTML before it's returned from `render()`, per
`AGENTS.md`'s "Sanitize all Markdown-derived HTML server-side (DOMPurify)... Never trust
client-supplied HTML" rule — this predates the HTML-styling work entirely and isn't specific to
`format: "html"`.

This spec (and Stages A/B) add no new place raw content reaches an output stream unsanitized:
`html-output-structure.md` §9 already confirms `headingLevelOffset`'s transform runs strictly
after sanitization; this stage's `inline`-delivery `style` attributes and responsive CSS are
built entirely from server-side hex constants/computed values, never from Markdown content. No
code change here — documenting the existing guarantee so a future reader of this spec series
doesn't wonder whether it was addressed.

## 4. Font loading strategy — out of scope, nothing to build yet

The source doc's item 12 anticipates self-hosted `@font-face` or CDN-loaded webfonts, "needed
because HTML font rendering depends on the viewer's environment, unlike embedded docx/pdf fonts."
**Every current `document-font` preset is already a system/OS font stack**
(`system-ui`/Georgia/`"Times New Roman"`/Palatino/Calibri/Verdana/Consolas/Garamond/`"Trebuchet
MS"` — `exportService.js`'s `document-font` registry, `style-panel-expansion.md` §4) — none of
them require loading anything. There is no webfont in this app's preset set to attach a loading
strategy to.

Cutting this from the current round rather than building speculative `@font-face`/CDN-loading
plumbing with nothing to exercise it: it becomes real, buildable scope only once a
`document-font` preset actually needs a non-system font, at which point it's a small addition to
whichever spec adds that preset — not a reason to block this round.

## 5. `inline` `cssDelivery`'s inherent limitations (discovered here, documented for Stage B)

Two gaps surfaced by this stage's work, specific to `html-output-structure.md` §2's `inline`
value, worth recording against that spec rather than silently working around:

- **No `:hover`/`:visited` link states** (§1) — pseudo-classes cannot be expressed via a literal
  `style` attribute. `inline` delivery gets only the unvisited `color`/`text-decoration`; hover/
  visited styling is simply unavailable in that mode. Not a bug — an inherent tradeoff of
  choosing maximum paste-portability over full styling.
- **No responsive breakpoints** (§2) — `@media` queries require a `<style>` block; `inline`
  delivery has none. Tables/body still get their base (non-responsive) inline values; the
  narrow-viewport scaling and table-scroll rules simply don't apply.

Both are limitations of `inline` delivery as a concept, not something this stage can fix without
contradicting what `inline` mode is _for_ (no `<style>` tag, full portability). Documented here as
a known, accepted tradeoff — flag at review if `inline` should instead be cut entirely rather than
ship with these gaps.

## 6. Out of scope

- Any new API field or client UI control — everything in this spec is baseline rendering.
- Font loading mechanism (§4) — no non-system font exists yet to need one.
- `:focus-visible` link styling — untouched.
- PDF/`.docx` — link-state pseudo-classes and responsive breakpoints have no meaning for a fixed
  page/paginated document; neither renderer is touched.

## 7. Security & error handling

No new surface — §3 confirms the existing sanitization boundary is unaffected; every new CSS rule
in this spec is a fixed, server-authored string (hex derivation, `@media` breakpoints), never
built from Markdown content.

## 8. Acceptance criteria (EARS)

Verification: **[A]** automated, **[M]** manual.

1. THE rendered `a` rule SHALL include `:hover` (derived ~15%-darker accent) and `:visited`
   (`softText`/`softTextDark` per `backgroundTheme`) states, in addition to the existing base
   color, for every `outputMode`/`cssDelivery` value except `inline` (§5). [A]
2. WHEN `cssDelivery` is `inline`, THE output SHALL apply the base link color only — no hover/
   visited styling, consistent with §5's documented limitation. [A]
3. WHEN viewport width is `≤640px`, THE exported HTML SHALL apply reduced `body`
   padding/font-size via the `@media (max-width: 640px)` rule, for `style-block`/
   `custom-properties-only` delivery. [M]
4. Wide tables SHALL scroll horizontally (`overflow-x: auto`) rather than overflow the viewport
   or force page-wide horizontal scrolling, for `style-block`/`custom-properties-only`
   delivery. [M]
5. WHEN `cssDelivery` is `inline`, THE output SHALL NOT include `@media` rules (§5's documented
   limitation), and tables SHALL render at their base (non-scrolling) width. [A]
6. Markdown-embedded raw HTML SHALL remain sanitized (DOMPurify) regardless of any option
   introduced by this spec or Stages A/B — no regression to the existing pipeline. [A]

## 9. Build order

1. Server: `hoverColor`-equivalent helper (or shared import, if the module boundary allows) →
   `:hover`/`:visited` link rules wired into the Stage A/B CSS builder → responsive `@media`/table
   rules added to the same builder, both gated correctly for `cssDelivery: 'inline'` (§5), tests
   alongside each (string/regex assertions on the generated `<style>` block per delivery mode).
2. No client work — nothing here is user-selectable.
3. Manual pass: resize a real exported HTML file's browser tab down to a phone width and confirm
   table scroll + font scaling; visit a link, confirm it turns to `softText`'s color afterward;
   confirm `inline`-mode output has no `<style>` tag and no hover/visited change. Update
   `README.md` (documents the link/responsive behavior is default, no new field); tick this stage
   in `claude/specs/stages/README.md`.

## 10. Open questions for review

- §1: reusing `softText`/`softTextDark` as the visited-link color, rather than authoring a fifth
  per-palette field — flag if visited links should look more distinct from code-block text than
  this reuse produces.
- §2: `640px` breakpoint and the specific `padding`/`font-size` reduction are proposals, not
  measured against real content — adjust once there's something to actually view on a phone.
- §5: whether `inline` delivery's gaps (no hover/visited, no responsive) are acceptable, or a
  reason to drop `inline` from `html-output-structure.md`'s `cssDelivery` enum entirely.
