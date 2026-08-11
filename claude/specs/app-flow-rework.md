# App flow & navigation rework (spec)

Stage 5 of `claude/PROJECT_PLAN.md` §11. Reworks both apps' step flow and switches step
navigation from local component state to routes, so browser back/forward (and in-app back
links) work within a session. Client-only — no `/api/*` contract changes (§4 of
`PROJECT_PLAN.md` is unaffected; every step here calls an endpoint that already exists).

## 1. Motivation

Two problems, addressed together because fixing the second means rewriting the same step
components anyway:

1. **Navigation.** `SlideDeckApp`/`DocumentConverterApp` hold their current step
   (`input`/`preview`/`enhance`/`export`) in `useState`. There's no browser history entry per
   step, so pressing back exits the app entirely instead of returning to the previous step.
2. **Flow order.** The current order (input → preview-with-editing → enhance → export) asks
   the user to commit to editing before they've chosen a format or style, then makes them
   choose format/style only once, right at the end. The reordered flow below asks for
   format/style decisions early (so the preview reflects real choices) and treats editing +
   enhancing + exporting as one final, revisitable step.

## 2. Scope

In scope: reordering both apps' step flow, converting steps to nested routes (`react-router`
— already a dependency, added for exactly this), an in-app back link on every step after
input, and a redirect-to-input guard for mid-flow routes entered with no content in memory.

Out of scope:

- Persisting state across a hard reload/new tab — still explicitly out of scope project-wide
  (`PROJECT_PLAN.md` §1). A mid-flow route entered with empty state redirects to input; this
  is the existing behavior's failure mode (reload always loses progress today too), just
  turned into a clean redirect instead of a blank/crashed page.
- Any `/api/*` route, request, or response shape change.
- The homepage (`claude/specs/stages/06-homepage.md`, still stage 6 — unaffected by this
  reorder since it only links to each app's root route, `/slide-deck` / `/document-converter`).

## 3. New step order (both apps)

Four steps, one route each, under each app's existing base path:

| #   | Step            | Route                                | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | --------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Input           | `/slide-deck`, `/document-converter` | Paste or upload Markdown (unchanged from today).                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2   | Format          | `.../format`                         | Choose the export format. Slide Deck: `pdf`\|`html` + the "include speaker notes" checkbox (export-shaping, so it travels with format, not style). Document Converter: `html`\|`docx`\|`pdf`.                                                                                                                                                                                                                                                     |
| 3   | Style + preview | `.../style`                          | Choose theme (Slide Deck) or style preset (Document Converter). Read-only preview beneath — **no editable textarea on this step**. Slide Deck's "▶ Present" button lives here (viewing, not editing).                                                                                                                                                                                                                                             |
| 4   | Edit + export   | `.../edit`                           | Editable content (per-slide for Slide Deck, whole document for Document Converter), AI enhance controls (improve/expand for Document Converter; improve/expand/notes for Slide Deck) with revert, and the export/download control — using the format/style chosen in steps 2–3. A "← Change format/style" link returns to step 2, preserving edits (state lives in the app-level component, which never unmounts across nested-route navigation). |

Steps 2–4 each render a small "← Back" link in addition to relying on the browser's own
back/forward, since not every user reaches for the browser button.

Presenter Mode remains a fullscreen overlay triggered from step 3, not a route of its own —
it's transient/fullscreen, not a page a user would want history to land back on. Exiting it
returns to step 3.

## 4. Navigation mechanics

- `SlideDeckApp`/`DocumentConverterApp` become route containers: a nested `<Routes>` with one
  `<Route>` per step, using `useNavigate()` in place of today's `setStep()`. Content state
  (`slides`/`markdown`, chosen format/theme/style, enhance-revert snapshot) stays lifted in
  the app component, so it survives navigating between its own nested routes.
- **Guard:** steps 2–4 check for empty state (`slides.length === 0` / `markdown === ''`) on
  mount and redirect to step 1 if it's missing — covers hard reload, a bookmarked mid-flow
  URL, or manually editing the address bar.
- Forward navigation (browser forward button, after having gone back) re-enters a later step
  with its state intact, since state isn't cleared by navigating away — only by the guard
  above or an explicit user action (e.g. starting over from input).

## 5. Acceptance criteria (EARS)

Verification: **[A]** automated (Vitest + RTL, `MemoryRouter`), **[M]** manual (real browser
back/forward buttons, which RTL can't drive).

1. WHEN the user completes the input step, THE app SHALL navigate to a distinct
   format-selection route. [A]
2. WHEN the user selects a format (and, for Slide Deck, a notes preference), THE app SHALL
   navigate to a distinct style-selection route. [A]
3. THE style-selection step SHALL render a read-only preview and SHALL NOT expose an editable
   textarea for slide/document content. [A]
4. WHEN the user selects a style/theme, THE app SHALL navigate to a distinct edit route
   exposing editable content, enhance controls with revert, and an export control. [A]
5. WHERE the user activates the in-app "← Back" link or the browser back button on any step
   after input, THE app SHALL return to the previous step with prior selections and any
   edited content intact. [A/M — automated for the in-app link, manual for the browser
   button]
6. WHERE the user then goes forward (browser forward button), THE app SHALL return to the
   later step with its state intact. [M]
7. WHERE a format/style/edit route is loaded directly with no content in memory (simulating a
   hard reload), THE app SHALL redirect to the input step rather than rendering a broken
   page. [A]
8. THE edit step's export control SHALL use the format and style/theme chosen in steps 2–3
   without requiring the user to re-select them. [A]
9. WHERE Slide Deck's Present control is invoked from the style step, THE app SHALL enter
   presenter mode as a fullscreen overlay and return to the style step on exit — presenter
   mode SHALL NOT be its own route. [M]
10. Existing per-step behavior (enhance/revert semantics, export format/style options, upload
    validation) SHALL be unchanged from stages 3–4 — this stage reorders and re-routes, it
    does not change what each control does. [A — existing tests continue to pass, relocated
    to their new step's test file]

## 6. Open question for review

- Step 4's format/style summary — the spec above says "← Change format/style" as one link
  back to step 2. An alternative is showing the current format and style as separate
  read-only chips, each linking back to its own step (2 or 3) directly, saving a click when
  only the style needs changing. Either is a small implementation detail; flagging in case
  there's a preference before this is built.
