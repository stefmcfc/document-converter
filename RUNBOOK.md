# RUNBOOK

Day-to-day operational reference. `README.md` covers what the app is and how to install it;
this covers running, verifying, and troubleshooting it.

## Starting and stopping

| Action                | Command                                        |
| --------------------- | ---------------------------------------------- |
| Start everything      | `npm run dev`                                  |
| Server only           | `npm run dev:server`                           |
| Client only           | `npm run dev:client`                           |
| Server without reload | `npm start`                                    |
| Stop                  | `Ctrl+C` in the terminal running `npm run dev` |

Confirm the server is up: `curl http://localhost:3001/api/health` should return
`{"status":"ok","enhancementAvailable":<bool>}`. `false` just means `OPENAI_API_KEY` isn't
set — expected until you configure a provider.

**Restarting cleanly (Windows).** `concurrently` spawns `nodemon` and `vite` as separate child
processes. Stopping the parent `npm run dev` process — especially when it was started
detached/backgrounded rather than via an interactive `Ctrl+C` — does not reliably kill those
children, so ports 3001/5173 can stay bound after the "stop" appears to succeed. Before
starting a fresh `npm run dev` (e.g. after pulling new code or changing `server/.env`), verify
the ports are actually free and kill any leftovers first:

```bash
netstat -ano | grep -E ":(3001|5173) " | grep LISTENING   # note the PID(s) in the last column
taskkill //PID <pid> //F                                   # repeat per leftover PID
```

(`//PID`/`//F` for Git Bash; drop the extra slash — `/PID`/`/F` — in cmd.exe or PowerShell.)

## Routine operations

**Switch AI provider (Slide Deck only — Document Converter has no AI enhancement).** Edit
`server/.env` (`OPENAI_BASE_URL`/`OPENAI_MODEL`/`OPENAI_API_KEY` — recipes in
`server/.env.example`), then restart the server; `nodemon` doesn't reload `.env` on save.

**Reinstall Puppeteer's browser**, if PDF export fails to launch:

```bash
npx puppeteer browsers install chrome
```

Export uses `headless: 'shell'` deliberately — if a visible Chrome window ever appears, the
wrong binary got installed; re-run the command above.

## Automated verification

```bash
npm run lint          # ESLint, server + client
npm run format:check  # Prettier, verify only
npm test              # node --test (server) + vitest (client)
```

All three must pass before committing — the `pre-push` git hook enforces `npm test` and
`npm run lint` automatically, and `pre-commit` runs `lint-staged` on the diff.

**Coverage gaps to know about:** none tracked right now for the Slide Deck app — both the
`aiService.js` provider logic and the client (including Presenter Mode's keyboard handling)
have real test coverage from day one this time, unlike the predecessor project.

## Manual QA checklist — app flow & navigation

Both apps follow input → step 2 → style+preview (read-only) → edit+export, one route per
step (`claude/specs/app-flow-rework.md`). Step 2 is "format" for Slide Deck
(`/slide-deck/format`) and "output" for Document Converter (`/document-converter/output`,
renamed by `claude/specs/document-converter-merge-docx-pdf-flow.md` — it's a 2-way Document/
HTML choice there now, not a 3-way format pick; PDF vs Word is decided at the download click
in step 4 instead). Automated tests drive this with `MemoryRouter`, but a real browser check
is worth doing before considering a flow change done:

1. Complete input → step 2 → style → edit in order; each step's URL changes.
2. The style step shows a read-only preview — no editable textarea.
3. The browser **back** button returns to the previous step with prior selections and any
   edited content intact; **forward** returns to the later step the same way.
4. Each step's in-app "← Back" link does the same as the browser back button.
5. Typing a mid-flow URL directly (e.g. `/document-converter/edit` with nothing entered yet)
   redirects to the input step instead of rendering a broken page.
6. The edit+export step's export uses the output type/style chosen earlier — no re-picking
   there, except which of PDF/Word to download (deliberately deferred to this step).

## Manual QA checklist — Document Converter export

Automated tests cover the pipeline (AST extraction, `.docx` XML structure, PDF pagination,
preset validation), but before considering a change to the export pipeline done, exercise
all 2 style presets × 3 formats through the UI (input → output → style → edit+export at
`/document-converter`, downloading both PDF and Word from the same edit+export visit when
output type is "Document" — that's the whole point of the merged flow):

1. Paste Markdown with headings, bold/italic/links, lists, a blockquote, a code fence, and a
   GFM table with mixed column alignment (`| :--- | :---: | ---: |`).
2. The style step's preview shows one continuous document — no slide tabs.
3. On the edit+export step, edits re-render on blur.
4. Export each format with each preset; confirm the `.docx` opens in Word/LibreOffice with
   real headings and formatting (not literal `**` markers), the PDF flows across pages, and
   the HTML file opens standalone in a browser.
5. Fonts/margins should visibly match across the three formats for the same preset
   (`formal-report` serif/roomy vs `compact-outline` sans/tight).
6. The table's left/center/right-aligned columns should render aligned as marked in every
   format and in the preview — `marked` emits an `align` attribute per the delimiter row, and
   it's easy for a future CSS change to reintroduce a blanket `text-align: left` on `th`/`td`
   that silently overrides it (see the `th[align=...]`/`td[align=...]` override rules in
   `client/src/index.css` and `server/apps/documentConverter/exportService.js`).
7. Toggle the style step to the **Sheet** layout (`claude/specs/style-step-sheet-layout.md`)
   and confirm the drawer opens with the same controls as the classic layout, closes via its
   ×/backdrop click/Escape, and reopens via "Customize style" without losing any already-made
   selections. Switch back to **Classic** and confirm it still looks exactly as it did before
   this feature existed.

**PDF/Word style options** (`claude/specs/document-style-options-pdf-docx.md`) — the font,
color palette, heading style, and page-break controls only appear on the style step when
`format` is `docx` or `pdf`; `format: "html"` should look exactly as it did before this
feature. It's too large a matrix to exhaustively click through (10 palettes × 4 heading
styles × 4 fonts), so spot-check instead: one non-`plain` heading style with a non-`default`
palette on a PDF export (confirm the page background stays white, the heading band/rule spans
the full content width, the table/link/code-block colors match the palette), one `.docx`
export with `pageBreakOnH1` on (confirm a new page starts before the second top-level
heading, not the first), and confirm `format: "html"` shows none of these controls.

## Manual QA checklist — Presenter Mode

Automated tests cover the logic (navigation bounds, notes toggle, fullscreen request/exit
calls), but a real browser check is worth doing before considering a change to
`PresenterMode.jsx` or `StyleStep.jsx` done, across all 3 themes:

1. From the style step (input → format → style), select a slide, hit **▶ Present** — opens
   full-screen on that slide.
2. `→`/`↓`/`Space`/click advances; `←`/`↑` goes back; no wrap-around at either end.
3. `Home`/`End` jump to first/last slide.
4. `N` toggles the notes panel; a slide with no notes shows the placeholder text.
5. `Esc` (or manually leaving fullscreen) returns to the style step with state intact.
6. No network activity while presenting — it renders from already-fetched slide `html`.

## Troubleshooting

**Server won't start / port in use, especially right after a restart.** A previous `npm run
dev` most likely didn't fully die — see "Restarting cleanly" above for how to find and kill
the leftover `nodemon`/`vite` processes. If the port is genuinely in use by something else,
change `PORT` in `server/.env` and the proxy target in `client/vite.config.js` to match.

**Server logs `listening on http://localhost:0` (or another unexpected port).** The shell
that launched it exports `PORT`, which wins over `server/.env` — dotenv never overrides
variables already in the environment. Some agent/CI shells export `PORT=0`. Launch with the
variable unset (`env -u PORT npm run dev`) or clear it in the shell first.

**`enhancementAvailable: false` despite a key in `.env`.** Restart `dev:server` — `nodemon`
doesn't pick up `.env` changes on save. Check for stray quotes/whitespace in the key.

**`/api/slide-deck/enhance` returns 502.** The message says why (bad key, provider rate
limit, connection failure, or an unparseable model response). Check
`OPENAI_BASE_URL`/`OPENAI_MODEL` match the provider you intend; full detail is logged
server-side only, never sent to the client.

**429 during normal use.** Slide Deck's `/enhance` and `/export`, and Document Converter's
`/export`, each share a per-IP limit (`RATE_LIMIT_MAX`, default 20/minute, tracked separately
per app). Raise it in `server/.env` for local testing.

**Export hangs or PDF is corrupt.** Confirm Chrome is installed for Puppeteer (see above) and
check the server console for a launch error.

**CORS error in the browser console.** The client origin doesn't match `CLIENT_ORIGIN` in
`server/.env` (default `http://localhost:5173`) — deliberate, per `claude/AGENTS.md`'s
security rules, so an arbitrary web page can't spend your configured AI key.

**Unexpected text printed to the server console on startup.** `dotenv` v17+ prints a rotating
promotional tip on every `.config()` call by default; `server/index.js` passes
`{ quiet: true }` specifically to suppress this. If you see it anyway, something reintroduced
a bare `require('dotenv').config()` call somewhere.

## Release process

1. `npm test`, `npm run lint`, `npm run format:check` all pass (enforced by `pre-push`
   regardless).
2. For Presenter Mode changes, run the manual QA checklist above.
3. `README.md` updated if features, endpoints, scripts, or configuration changed.
4. Merge to `main` with `--no-ff`; never delete the feature/fix branch.
5. Tick the relevant item in `claude/PROJECT_PLAN.md` Section 12 (or `claude/ROADMAP.md`,
   once it exists).
