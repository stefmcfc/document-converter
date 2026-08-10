---
name: verify
description: Build/launch/drive recipe for verifying changes to this app end-to-end (server + Vite client), learned during the stage-4 verification pass.
---

# Verifying this app end-to-end

## Launch

- `npm run dev` from the repo root starts server (nodemon, port 3001) + client (Vite, 5173).
- **Gotcha:** if the invoking shell exports `PORT` (some agent shells set `PORT=0`), it
  overrides `server/.env`'s `PORT=3001` — dotenv never overrides existing env vars, and the
  server binds an ephemeral port. Launch with `env -u PORT npm run dev`.
- Ready when `curl http://localhost:3001/api/health` returns `{"status":"ok",...}`.
  `enhancementAvailable: true` means a real AI key is configured — an enhance click will
  spend it (one small request; fine for verification).
- See `RUNBOOK.md` "Restarting cleanly (Windows)" — orphaned `nodemon`/`vite` children hold
  3001/5173 after a backgrounded parent dies. Check `netstat`, `taskkill` leftovers first.

## Drive

- Puppeteer is already in root `node_modules` — `require` it by absolute path from a script
  in a temp dir **outside the repo** (nodemon watches `*.*` and restarts on any repo write).
- Apps: `http://localhost:5173/slide-deck`, `http://localhost:5173/document-converter`.
  Both flow input → preview → enhance → export.
- Textareas are React-controlled: set value via the native
  `HTMLTextAreaElement.prototype.value` setter, dispatch `input`, and **focus before
  blur** — `blur()` on an unfocused element fires nothing, and blur-in-the-same-tick sees
  stale React state; put ~250ms between input and blur like a human would.
- Downloads: CDP `Browser.setDownloadBehavior` with `behavior: 'allow'` into the temp dir,
  then poll for the file. Check signatures: `PK` (docx), `%PDF` (pdf).
- Inspect docx output by unzipping with `jszip` (devDependency) and reading
  `word/document.xml`.

## Worth probing

- `/api/documents/*` and `/api/slide-deck/*`: malformed JSON, empty markdown, typo'd
  preset/theme/mode, >5MB body (413), non-.md upload — all should return the
  `{ error: "..." }` shape with a named message, never a stack trace.
- Exported HTML must be self-contained: no `<link>`/`<script>`/external fetches; open it
  via `file://` in the driven browser to confirm it renders standalone.
