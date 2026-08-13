# HTML export — interactive extras & table interactivity (spec)

Stage D of the four-part HTML styling-options work (`html-dark-mode-theme.md` §"Staging note") —
ships **last**, after Stages A–C, per the user's explicit call on 2026-08-13: the source doc
marked all four items here "(optional/nice-to-have)" itself (items 13–14), so this stage is the
one most likely to get cut or descoped if the earlier three run long, rather than one of them.

Covers the source doc's "New (HTML only)" items 13 (code-block copy button, scroll-spy TOC
sidebar, collapsible sections) and 14 (sticky table header, row hover). Unlike Stages A–C, this
is the first stage that needs **client-side JavaScript embedded in the exported document
itself** — every prior stage was pure HTML/CSS. That's a real step up in complexity and risk
surface, not a detail to gloss over.

**Naming collision, worth stating explicitly:** "collapsible sections" here means collapsing
_document content_ (e.g. a `##` section and everything under it, in the reader's browser) — a
completely different thing from `style-panel-expansion.md` §1's "collapsible sections," which
collapses the _style panel's own controls_ in the converter app's UI. Same word, unrelated
features; don't conflate them when implementing.

## 1. Code-block copy button (`codeCopyButton`)

New boolean, default `false`.

- Each `<pre>` gets a `position: relative` rule (CSS) and one injected child
  `<button class="md-code-copy" type="button">Copy</button>` (`position: absolute`, top-right
  corner) — no wrapper element needed, `pre` itself becomes the positioning context.
- One small inline `<script>` block (added to the export only when `codeCopyButton` is `true`):
  a `click` listener on `.md-code-copy` buttons that reads the sibling code text
  (`event.target.closest('pre').textContent`, excluding the button's own label) and calls
  `navigator.clipboard.writeText(...)`, with a brief "Copied" label swap for feedback. No
  framework, no build step — this ships as literal vanilla JS text embedded in the exported file
  by the server, same trust level as the CSS the server already generates (§4 covers why this
  isn't a new sanitization concern).
- Works in both `outputMode` values, all `cssDelivery` values (the `<script>` block is delivery-
  mechanism-independent — it's not a styling concern, so `inline`'s CSS limitations
  (`html-reader-polish.md` §5) don't apply here).

## 2. Scroll-spy TOC sidebar (`scrollSpyToc`)

New boolean, default `false`. The most structurally involved item in this stage.

- **Depends on heading anchor ids** (`html-output-structure.md` §4). When `scrollSpyToc` is
  `true`, the server forces `headingAnchors: true` regardless of what the client sent — a TOC
  with no anchors to link to is meaningless, and requiring the client to remember to set both
  independently is a worse contract than the server just guaranteeing the dependency. This
  amends `html-output-structure.md`'s field: `headingAnchors` becomes "`true` if the client set
  it, **or** if `scrollSpyToc` is `true`."
- Renders a `<nav class="md-toc">` sidebar (a nested `<ul>` of links to each heading's anchor,
  indentation mirroring heading level, respecting `headingLevelOffset` if also set) alongside the
  main content — a real layout addition (fixed/sticky-positioned sidebar column), not just a
  content-area insertion. Needs its own responsive behavior on top of `html-reader-polish.md`
  §2's narrow-viewport rules (a fixed sidebar has no room on a phone width) — collapse to a
  toggleable/hidden drawer under the same `640px` breakpoint, exact mechanism left to
  implementation.
- JS: an `IntersectionObserver` watching each heading, toggling an `.is-active` class on the
  corresponding TOC entry as the reader scrolls past it — no scroll-event polling.
- **Fragment-mode caveat:** a fixed/sticky sidebar assumes it owns the viewport's right-hand
  margin, which isn't a safe assumption when embedded into an arbitrary host page's layout.
  Recommend restricting `scrollSpyToc` to `outputMode: 'standalone'` only (400 if requested with
  `fragment`) rather than shipping a sidebar that likely collides with host-page content — flagged
  as an open question (§8) rather than settled here, since it's a real behavior restriction, not
  just an implementation detail.

## 3. Collapsible content sections (`collapsibleSections`)

New boolean, default `false`. The one item in this whole four-spec series that needs a real
**document-tree transform**, not a tag-rename or a CSS addition — everything before this was
either a simple per-tag change (heading offset) or additive CSS/attributes. Grouping is
structural: every heading and the content between it and the next heading of the same-or-shallower
level must be gathered into one `<details><summary>{heading}</summary>{grouped content}</details>`
wrapper, nested (an `h2`'s content includes any `h3`s and their own content underneath it, each
becoming its own nested `<details>`).

**Implementation note — genuinely open, not a style choice:** the rendered HTML today is a flat
sequence of sibling block elements (`h1, p, p, h2, ul, ...`); grouping requires either (a) a
proper server-side HTML tree walk (this app has no HTML-parsing dependency today — `cheerio` or
similar would be new), or (b) doing the grouping at the AST stage, before HTML serialization,
reusing/adapting `markdownAst.js`'s existing tree (built for `.docx`, but already the right shape
— nodes with heading levels — for exactly this kind of "what belongs under this heading" grouping).
(b) avoids a new dependency and reuses an existing, tested structure; recommend evaluating it
first at implementation time rather than defaulting to a new HTML-parsing library.

- Default state: open (`<details open>`) — collapsing is a reader-initiated action, not the
  document's default presentation, mirroring `style-panel-expansion.md` §1's "why open by
  default" reasoning for the app's own panel.
- Interacts with `headingLevelOffset`: grouping follows the _pre-offset_ heading hierarchy (levels
  relative to each other), then the shifted tag is what actually renders — offset changes what
  tag a heading becomes, not which content is nested under it.

## 4. Table interactivity (`tableInteractivity`)

New boolean, default `false`. Pure CSS, no JS, no dependency on anything else in this stage:

```css
thead th {
  position: sticky;
  top: 0;
  background:
    <table header background,
    same token already resolved by tableStyle>;
}
tbody tr:hover {
  background:
    <a light tint,
    e.g. color-mix or a fixed 4% overlay — TBD>;
}
```

- **Sticky header:** `position: sticky; top: 0;` on `thead th` needs no wrapper/JS — it sticks to
  the top of its nearest scrolling ancestor, which for `outputMode: 'standalone'` is the browser
  viewport itself.
- **Fragment-mode caveat, same shape as §2's:** in `fragment` mode, "nearest scrolling ancestor"
  is whatever the _host page_ provides, which this app has no visibility into — the sticky
  behavior may look fine, mis-stick to a container edge, or do nothing, entirely dependent on the
  host page's own layout. Unlike §2 (recommended standalone-only), this one is harmless if it just
  doesn't stick correctly, so allowing it in both `outputMode` values with a documented caveat
  (rather than a hard restriction) is the more reasonable default — but flagged for the same
  review pass as §2 since it's the same underlying tension.
- **Row hover:** straightforward `tbody tr:hover { background: ... }` — exact tint value not
  pinned down (a fixed low-opacity overlay works for both light/dark themes without needing a
  fifth per-palette token; confirm at implementation time).

## 5. API contract

`POST /api/documents/export` grows four fields, all `format: "html"`-only:

| Field                 | Type      | Required when        | Notes                                                                                                                         |
| --------------------- | --------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `codeCopyButton`      | `boolean` | `format` is `"html"` |                                                                                                                               |
| `scrollSpyToc`        | `boolean` | `format` is `"html"` | forces `headingAnchors: true`; recommend rejecting (400) if combined with `outputMode: 'fragment'` (§2, pending confirmation) |
| `collapsibleSections` | `boolean` | `format` is `"html"` |                                                                                                                               |
| `tableInteractivity`  | `boolean` | `format` is `"html"` |                                                                                                                               |

## 6. Client UI

- `StyleOptionsPanel.jsx` gains an "Interactive Extras" section (or similar), shown only for
  `outputType: 'html'`, with four checkboxes matching §1–§4. If §2's fragment restriction is
  confirmed, `scrollSpyToc`'s checkbox is disabled (with explanation) whenever `outputMode` is
  `'fragment'`, same disabled-with-explanation pattern `html-output-structure.md` §7 already
  established for the Theme section.
- `DocumentPreview.jsx`: the live preview is a static rendering — it's reasonable for the copy
  button/scroll-spy/collapsible behaviors to **not** be interactively demonstrated in the preview
  pane (no `IntersectionObserver` wiring needed just for a preview), showing only the static
  visual cues (a copy-button icon present, a TOC sidebar rendered, sections shown open) rather
  than fully functional interactivity — consistent with `document-style-options-pdf-docx.md` §6's
  precedent of the preview reflecting _look_, not full runtime behavior (e.g. `pageBreakOnH1`'s
  preview is a dashed line, not an actual page break).
- `DocumentConverterApp.jsx`/`api.js`: state + wiring for all four fields.

## 7. Out of scope

- Syntax highlighting — cut from the whole four-spec series (`html-dark-mode-theme.md` intro).
- Any drag-reorder, search, or other TOC/content interactivity beyond scroll-spy highlighting.
- PDF/`.docx` — none of these concepts apply to a paginated/fixed document.
- Making any of these four defaults `true` — all default `false`, consistent with this being the
  explicitly-optional stage.

## 8. Security & error handling

**New surface, unlike Stages A–C:** this is the first stage that embeds a `<script>` block in
exported output. The script is entirely server-authored, fixed-string JS (no user/Markdown
content is ever interpolated into it) — the same trust boundary as the CSS every prior stage
already generates, so it doesn't create a new place for Markdown-sourced content to reach
executable code. `document.js`'s existing DOMPurify pass is unaffected — it sanitizes the
_content_ HTML; this stage's `<script>` is added by the export renderer afterward, never derived
from sanitizer input.

- `navigator.clipboard.writeText` requires a secure context (HTTPS or `localhost`) — copy buttons
  silently no-op (or should show a graceful fallback message) when a reader opens the exported
  file directly from disk (`file://`) or over plain HTTP; document this as a known limitation
  rather than treating it as a bug.
- All four fields are plain `zod` booleans — no new validation complexity.

## 9. Acceptance criteria (EARS)

Verification: **[A]** automated, **[M]** manual.

1. WHEN `codeCopyButton` is `true`, every `<pre>` SHALL contain a copy button that, when clicked
   in a real browser, copies that block's code text to the clipboard. [M]
2. WHEN `codeCopyButton` is `false` (default), no button or extra `<script>` SHALL be present. [A]
3. WHEN `scrollSpyToc` is `true`, THE output SHALL include a TOC sidebar linking every heading's
   anchor id, `headingAnchors` SHALL be forced `true` even if the client sent `false`, and the
   correct TOC entry SHALL highlight as the reader scrolls past each section. [A/M]
4. IF `scrollSpyToc` is `true` and `outputMode` is `fragment`, THEN the API SHALL respond 400
   (pending confirmation of §2's restriction — see Open Questions). [A]
5. WHEN `collapsibleSections` is `true`, every heading's content SHALL be wrapped in an open-by-
   default `<details>`, correctly nested by heading level, and a reader SHALL be able to collapse
   any section independently without affecting others. [A/M]
6. WHEN `tableInteractivity` is `true`, table header rows SHALL stick to the top while scrolling
   past a long table (standalone mode), and hovering a body row SHALL visibly highlight it. [M]
7. All four fields SHALL default to `false`, reproducing Stages A–C's output exactly when
   unset. [A]
8. THE style panel SHALL show the "Interactive Extras" section only for `outputType: 'html'`. [M]

## 10. Build order

1. Server: `codeCopyButton` (button injection + script) → `tableInteractivity` (CSS-only) →
   `collapsibleSections` (tree-transform — resolve the AST-reuse-vs-new-dependency question
   first, §3) → `scrollSpyToc` (TOC generation + `IntersectionObserver` script + the
   `headingAnchors` force-true amendment) → `routes.js` schema, tests alongside each.
2. Client: four checkboxes in a new panel section → conditional disable for `scrollSpyToc` +
   fragment mode (if §2 confirmed) → `DocumentPreview.jsx` static-cue rendering → state wiring.
3. Manual pass: **this stage needs real-browser verification more than any prior one** — clipboard
   API, `IntersectionObserver` highlighting, and nested `<details>` collapse/expand all only prove
   themselves in an actual browser tab, not by reading generated HTML strings. Open a real export
   with all four enabled, click through each behavior. Update `README.md`; tick this stage in
   `claude/specs/stages/README.md`.

## 11. Open questions for review

- §2/§4: whether `scrollSpyToc`/`tableInteractivity` should be restricted (hard 400) or merely
  caveated (works, may look imperfect) when combined with `outputMode: 'fragment'` — proposed
  restricting `scrollSpyToc` only; confirm before building either.
- §3: AST-reuse vs. new HTML-parsing dependency for `collapsibleSections` — the one real
  architectural decision in this whole four-spec series; resolve before starting this item
  specifically (the other three items in this stage don't block on it).
- §4: exact row-hover tint value — not pinned down, low stakes, fine to decide at implementation
  time.
- Whether this stage is worth building at all if Stages A–C already ran long — explicitly the
  most cuttable of the four per the source doc's own "optional/nice-to-have" framing; revisit
  after Stage C's check-in.
