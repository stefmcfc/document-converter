# Stage 5 — App Flow & Navigation Rework

**Status:** ✅ Built (2026-08-10), merging to `main` alongside stage 4 after user sign-off.

## Summary

Reorders both apps' step flow (input → format → style+preview (read-only) → edit+export, AI
enhance folded into the final step) and switches step navigation from local `useState` to
nested routes, so browser back/forward and an in-app back link work within a session.
Inserted ahead of the originally-planned stage 5 (Homepage, now stage 6) because it touches
the same step-flow code the homepage will link into, and doing the routing rework once — for
both apps, together — is cheaper than doing it twice.

**Full spec:** [`claude/specs/app-flow-rework.md`](../app-flow-rework.md) — motivation, the
new step order per app, navigation mechanics (nested routes, the empty-state redirect guard),
and EARS acceptance criteria. This doc tracks delivery status; keep the criteria below in
sync with the source spec if either changes.

## Planned delivery

- `client/src/apps/slideDeck/SlideDeckApp.jsx` and `documentConverter/DocumentConverterApp.jsx`
  restructured as nested-route containers (`useNavigate` replacing `setStep`).
- New per-step route components where the existing ones combined concerns that the new flow
  splits apart (format step, style+preview step, edit+export step) — existing components
  (`PreviewStep`, `EnhanceStep`, `ExportStep`, `ThemeSelector`, `StylePresetSelector`, etc.)
  get reshaped or split rather than rewritten from scratch where their internals still apply.
- Empty-state redirect guard on every mid-flow route.
- In-app "← Back" link on steps 2–4.
- Client tests relocated/rewritten alongside the restructured components, using
  `MemoryRouter` to drive route-based navigation assertions.

## Acceptance criteria (EARS)

Copied from `claude/specs/app-flow-rework.md` §5 — see that file for full context per
criterion.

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
   edited content intact. [A/M]
6. WHERE the user then goes forward (browser forward button), THE app SHALL return to the
   later step with its state intact. [M]
7. WHERE a format/style/edit route is loaded directly with no content in memory, THE app
   SHALL redirect to the input step rather than rendering a broken page. [A]
8. THE edit step's export control SHALL use the format and style/theme chosen in steps 2–3
   without requiring re-selection. [A]
9. WHERE Slide Deck's Present control is invoked from the style step, THE app SHALL enter
   presenter mode as a fullscreen overlay and return to the style step on exit — presenter
   mode SHALL NOT be its own route. [M]
10. Existing per-step behavior (enhance/revert semantics, export options, upload validation)
    SHALL be unchanged — this stage reorders and re-routes, it does not change what each
    control does. [A]

## Open questions for review

- Step 4's format/style summary UI — one "← Change format/style" link back to step 2, or two
  separate chips linking to steps 2 and 3 independently. See spec §6. _Resolved: single link
  for now — separate per-field chips are a candidate for later styling work, not v1 of this
  stage._

## Delivered (2026-08-10)

Both apps rebuilt as nested-route containers exactly per plan: `FormatStep.jsx`,
`StyleStep.jsx`, `EditExportStep.jsx` per app, replacing the old `PreviewStep`/`EnhanceStep`/
`ExportStep` trio (deleted, not kept alongside). 39 Slide Deck + 28 Document Converter client
tests (was 68 total across both, now 77 — net +9, since some old per-step tests consolidated
into the merged edit+export step's test file). Full suite (114 server + 77 client) green,
lint clean.

Two things surfaced only by driving the real app (not caught by the component-level tests,
which mock their handler props rather than exercising the actual app-level state):

- **`MarkdownInput` didn't restore prior content on back-navigation.** It seeded its textarea
  from a bare `useState('')`, so navigating back to the input step showed a blank box even
  though the app already had the markdown in state. Fixed by adding an `initialMarkdown` prop
  (shared component, both apps); `SlideDeckApp` also gained a `markdown` state variable it
  didn't need before, since it used to discard the raw text immediately after parsing slides.
  This is EARS 5's "prior content intact" requirement working correctly now — verified with
  real browser back/forward via Puppeteer, not just the `MemoryRouter` unit tests.
- **Slide Deck's enhance-slide-list duplicated the slide-nav tabs.** The old `EnhanceStep`
  listed every slide's title (with a conditional per-slide Revert button) because it had no
  other slide navigation of its own. Once folded into `EditExportStep` — which already has
  the slide-nav tabs right below it — that list showed the same titles twice in a row with no
  new information most of the time. Fixed: the list only renders (and only lists) slides that
  currently have a pending revert, so it's invisible until there's something to revert, and
  never duplicates the tabs.

Verification: real end-to-end pass via Puppeteer against the live dev server for both apps —
full input→format→style→edit flow, browser back/forward (`page.goBack()`/`page.goForward()`,
not just simulated), the in-app back link, the empty-state redirect guard (direct navigation
to `/document-converter/edit` with nothing entered), Present→Escape from the style step, and
one real AI enhance call (`enhancementAvailable: true` against the configured provider) —
screenshots confirm the app renders correctly styled at every step, not just green tests.

Deviations from spec: none beyond the two fixes above, which are within the spec's intent
(EARS 5 and general "unchanged behavior" respectively) rather than scope changes.

## Notes

- No server/API changes — purely a client routing and component-layout rework.
- Must not start before this stage doc's status changes to reflect user sign-off on the spec,
  per `AGENTS.md`'s spec-first practice for non-trivial features.
