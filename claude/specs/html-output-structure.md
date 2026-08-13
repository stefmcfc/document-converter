# HTML export — output structure & embedding (spec)

Stage B of the four-part HTML styling-options work (`html-dark-mode-theme.md` §"Staging note" has
the full list and ordering, confirmed with the user 2026-08-13). Builds on Stage A's
`renderStandaloneHtmlDocument`/`backgroundTheme` — read that spec first, particularly §2 (the
light-mode-parity prerequisite) and §4's `transparent` value, which this spec's `fragment` mode is
easy to confuse with (§1 below draws the line).

Covers the source doc's "New (HTML only)" items 1, 3, 4, 6, 7 (output mode, CSS delivery
mechanism, fragment scoping, heading anchor IDs, heading level offset).

## 1. `outputMode`: `standalone` vs `fragment`

New field, `"standalone"` (default) | `"fragment"`.

- **`standalone`** — today's behavior (as extended by Stage A): a full `<!DOCTYPE html>` document
  with `<head>`/`<style>`/`<body>`, `backgroundTheme` applied.
- **`fragment`** — no `<!DOCTYPE>`, `<html>`, `<head>`, or `<body>` wrapper; just the rendered
  content wrapped in one `<div class="md-content">` (§3), meant to be inserted into an existing
  host page (e.g. via `innerHTML` or a CMS "paste HTML" block).
- **`backgroundTheme` (Stage A) is not applied in fragment mode** — no page background, no
  `body` color override; the fragment inherits the host page's own text color and background.
  This narrows Stage A §6's API contract: `backgroundTheme` is required when `format` is `"html"`
  **and** `outputMode` is `"standalone"`; not required (and ignored if sent) when `outputMode` is
  `"fragment"`.
- Distinct from Stage A's `backgroundTheme: 'transparent'` (a _standalone_ document that just
  doesn't paint a background fill, but still has `<head>`/`<style>`/full-document structure) —
  `fragment` mode has no document structure at all. Don't conflate the two; `transparent` answers
  "no background," `fragment` answers "no document."

## 2. CSS delivery mechanism (`cssDelivery`)

New field, three supported values — **not** four; "external stylesheet" (the source doc's fourth
option) is out of scope for this stage, see §2.1.

| Value                    | Behavior                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `style-block`            | **Default.** Today's mechanism (Stage A): a `<style>` block declaring `:root`-scoped (standalone) or `.md-content`-scoped (fragment) custom properties with resolved literal values, plus semantic selectors (`h1`, `a`, `pre`, `table`...) referencing them via `var(--doc-*)`.                                                                                                    |
| `inline`                 | No `<style>` tag at all. Every styled element gets a literal `style="..."` attribute with fully-resolved values baked in at render time (no custom properties — inline attributes can't usefully declare them). Best portability into contexts that strip `<style>`/`<head>` on paste (rich-text editors, some email/CMS import paths).                                             |
| `custom-properties-only` | Same `<style>` block and selector structure as `style-block`, but the `:root`/`.md-content` custom-property _declarations_ are omitted — selectors reference `var(--doc-accent, <light-default-fallback>)` and expect the **host page** to define the real `--doc-*` values. "Bring your own theme," reusing this app's semantic structure/token names without its resolved colors. |

Default: `style-block`.

### 2.1 Out of scope: external stylesheet

The source doc's fourth option ("external stylesheet") doesn't fit this app's export model: `/api/
documents/export` is a stateless, single-response download (`Content-Disposition: attachment`) —
there's no persistent file storage or stable URL to host a second `.css` file at, and no existing
mechanism in this codebase for multi-file downloads (a `.zip` would be the natural fix, but that's
a real architecture addition, not a CSS-delivery detail). Cutting it from this stage rather than
building a bespoke hosting mechanism to support one enum value; revisit as its own spec if this
becomes a real ask.

## 3. Fragment scoping

Fixed wrapper class, **not user-configurable** — consistent with this app's presets-only stance
(`PROJECT_PLAN.md` §6): every `fragment`-mode export wraps its content in
`<div class="md-content">...</div>`. All `style-block`/`custom-properties-only` selectors that
would be bare-tag (`h1`, `a`, `table`) in `standalone` mode are prefixed `.md-content ` in
`fragment` mode, so the export can't clobber the host page's own `h1`/`a`/`table` styling outside
the wrapped region. `inline` delivery needs no scoping (attributes only ever affect their own
element).

Implementation: the CSS-string builder introduced in `html-dark-mode-theme.md` §2 (shared between
what's now `renderStandaloneHtmlDocument` and this stage's fragment path) takes a `scopePrefix`
parameter — `''` for standalone, `'.md-content '` for fragment — prepended to every selector,
rather than maintaining two parallel copies of the same rule set.

## 4. Heading anchor IDs (`headingAnchors`)

New boolean, default `false` (an opt-in behavior change, not silently on — consistent with
`pageBreakOnH1`'s precedent).

When `true`, every rendered heading gets a slug `id` derived from its text content (lowercase,
non-alphanumeric runs collapsed to a single `-`, leading/trailing `-` trimmed), so headings become
directly linkable via URL fragment (`#some-heading`) for deep-linking or an externally-built TOC.
Duplicate slugs within one document get a numeric suffix (`heading`, `heading-1`, `heading-2`, …),
first-occurrence-wins on the bare slug. No visible in-document UI (no anchor icon on hover) — that
kind of interactive chrome belongs with `html-interactive-extras.md`'s scroll-spy TOC item, not
here; this is purely the `id` attribute.

Applies identically in both `outputMode` values.

## 5. Heading level offset (`headingLevelOffset`)

New integer, `0`–`5`, default `0`. Primarily a `fragment`-mode feature (embedding rendered content
under a host page's own `<h1>`, so the document's own top-level heading shouldn't collide with
it) but not restricted to it — allowed in `standalone` mode too, in case a document is deliberately
authored starting at `##` for some other structural reason.

When `N > 0`, every heading level in the output shifts down by `N`, clamped at `h6` (so an `h1`
with `headingLevelOffset: 3` becomes `h4`; an `h5` with the same offset clamps to `h6` rather than
overflowing past it). Purely a tag-level transform — heading _text_/content/anchor-id generation
(§4) are unaffected by the shift.

**Implementation note:** `server/shared/markdown.js`'s `render()` is shared across Slide Deck and
Document Converter — this transform must not touch it. Apply the shift as a post-processing pass
over the already-rendered HTML specific to the document-converter export path (a small regex/
string pass matching `<h([1-6])` opening tags is adequate given `marked`'s consistent, predictable
heading-tag output; a custom `marked` `Renderer` override scoped to this one call site is the more
robust alternative if the regex approach proves fragile against edge cases like a heading
containing a literal `<h1>`-looking code span — decide at implementation time by trying the
regex approach against the existing Markdown fixtures first).

## 6. API contract

`POST /api/documents/export` grows four fields, all `format: "html"`-only:

| Field                | Type                                                        | Required when        |
| -------------------- | ----------------------------------------------------------- | -------------------- |
| `outputMode`         | `"standalone"` \| `"fragment"`                              | `format` is `"html"` |
| `cssDelivery`        | `"style-block"` \| `"inline"` \| `"custom-properties-only"` | `format` is `"html"` |
| `headingAnchors`     | `boolean`                                                   | `format` is `"html"` |
| `headingLevelOffset` | integer `0`–`5`                                             | `format` is `"html"` |

Amends Stage A §6: `backgroundTheme` is required when `format` is `"html"` **and** `outputMode`
is `"standalone"` (not required, and ignored if present, when `outputMode` is `"fragment"`) — the
`zod` `superRefine` for `format: "html"` grows this nested condition.

## 7. Client UI

- `OutputStep.jsx` or `StyleOptionsPanel.jsx` (implementation's call which — `outputMode` is
  arguably closer to "what format of file" than "how it's styled", worth a look at both
  components' existing scope before deciding) gains an `outputMode` control, visible only when
  `outputType` is `'html'`.
- `StyleOptionsPanel.jsx` gains a new "Embedding" (or similar) section, shown only for
  `outputType: 'html'`, holding `cssDelivery` (radiogroup), `headingAnchors` (checkbox),
  `headingLevelOffset` (number input, 0–5). Stage A's new "Theme" section becomes conditionally
  disabled/hidden when `outputMode` is `'fragment'`, per §1's "not applied" rule — greyed out with
  a short explanatory note rather than silently removed, so a user who picked a theme and then
  switches to fragment mode understands why it stopped mattering.
- `DocumentPreview.jsx`: fragment mode's preview can't show a literal host-page embedding, but
  should visually approximate it — render the preview pane without the standalone
  background/theme treatment when `outputMode` is `'fragment'`, same spirit as
  `document-style-options-pdf-docx.md` §6's "preview stays visually consistent with what you're
  about to download."
- `DocumentConverterApp.jsx`/`api.js`: new state + wiring for all four fields, thread through
  `StyleStep`/`EditExportStep`/`exportDocument()`.

## 8. Out of scope

- External stylesheet delivery (§2.1).
- Custom/configurable wrapper class names (§3) — fixed `.md-content` only.
- Any visible anchor-link UI on headings (§4) — id attribute only.
- PDF/`.docx` — every field here is HTML-only; no other renderer changes.
- Dark mode / `backgroundTheme` itself — `html-dark-mode-theme.md`, this spec only narrows when
  it's required.

## 9. Security & error handling

No new surface — all four fields validated by `zod` enums/ranges before reaching the renderer.
`headingLevelOffset`'s regex/renderer-override transform operates only on already-`marked`-
rendered, already-sanitized HTML (`server/shared/markdown.js`'s existing DOMPurify pass runs
before this transform, unchanged) — it does not introduce a second place raw user content could
reach an output stream unsanitized.

## 10. Acceptance criteria (EARS)

Verification: **[A]** automated, **[M]** manual.

1. WHEN `outputMode` is `fragment`, THE exported HTML SHALL contain no `<!DOCTYPE>`/`<html>`/
   `<head>`/`<body>` tags, and SHALL wrap the rendered content in
   `<div class="md-content">...</div>`. [A]
2. WHEN `outputMode` is `fragment`, `backgroundTheme` SHALL NOT be required by the API and SHALL
   NOT affect the output even if sent. [A]
3. WHEN `outputMode` is `standalone` (default), output SHALL be unchanged from Stage A's
   behavior. [A]
4. WHEN `cssDelivery` is `inline`, THE output SHALL contain no `<style>` tag, and styled elements
   SHALL carry literal `style="..."` attributes with resolved values. [A]
5. WHEN `cssDelivery` is `custom-properties-only`, THE `<style>` block SHALL contain selector
   rules referencing `var(--doc-*, ...)` but SHALL NOT declare resolved `--doc-*` values in
   `:root`/`.md-content`. [A]
6. WHEN `outputMode` is `fragment`, every CSS selector emitted by `style-block`/
   `custom-properties-only` SHALL be scoped under `.md-content`, not bare-tag. [A]
7. WHEN `headingAnchors` is `true`, every heading SHALL have a unique, deterministic slug `id`;
   duplicate heading text SHALL produce numerically-suffixed ids. [A]
8. WHEN `headingAnchors` is `false` (default), no heading SHALL have an `id` attribute added by
   this feature. [A]
9. WHEN `headingLevelOffset` is `N > 0`, every heading tag SHALL shift down by `N` levels, clamped
   at `h6`; heading text/content SHALL be unchanged. [A]
10. THE style panel SHALL show the "Embedding" section and `outputMode` control only when
    `outputType` is `'html'`. [M]
11. WHEN `outputMode` is `fragment`, THE Theme section (Stage A) SHALL be visibly disabled with
    an explanation, not silently hidden. [M]

## 11. Build order

1. Server: `scopePrefix`-parameterized CSS builder (§3, shared with Stage A's renderer) →
   `outputMode`/fragment-wrapper rendering (§1) → `cssDelivery` variants (§2) →
   `headingAnchors` slug generation (§4) → `headingLevelOffset` transform (§5) → `routes.js`
   schema amendments (§6), tests alongside each.
2. Client: `outputMode` control → "Embedding" section (`cssDelivery`/`headingAnchors`/
   `headingLevelOffset`) → Theme-section disable-on-fragment behavior → `DocumentPreview.jsx`
   fragment-mode rendering → state wiring, tests alongside each.
3. Manual pass: embed a real `fragment`-mode export into a throwaway host HTML page locally and
   confirm it doesn't leak styles onto host elements outside `.md-content`; confirm
   `headingLevelOffset` against a multi-level fixture; confirm `inline`/`custom-properties-only`
   delivery by reading the raw exported HTML. Update `README.md`; tick this stage in
   `claude/specs/stages/README.md`.

## 12. Open questions for review

- §7: whether `outputMode` belongs on `OutputStep.jsx` (format-selection step) or
  `StyleOptionsPanel.jsx` (style step) — leaning style step since it doesn't change the concrete
  downloadable format the way `docx`/`pdf` do, but flagging since `OutputStep.jsx` is literally
  where "document vs html" is chosen today.
- §5: regex vs custom-renderer approach for `headingLevelOffset` — implementation-time call,
  noted as an open technical decision rather than settled here.
- §2: naming — `style-block`/`inline`/`custom-properties-only` are my best guess at
  self-explanatory values; happy to rename before building, same as prior specs' preset-naming
  open items.
