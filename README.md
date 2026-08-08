# Markdown Converter

A small suite of Markdown-processing tools. Currently: a **Slide Deck Generator** (paste or
upload Markdown, preview as slides with themes, enhance with AI, present full-screen, export
to PDF or interactive HTML). A **Document Converter** app is planned next — see
`claude/PROJECT_PLAN.md`.

> Fresh start from [`ai-slide-deck-generator-specs`](https://github.com/stefmcfc/ai-slide-deck-generator-specs)
> — see `claude/migration-notes.md` for what carried over and why.

## Quickstart

```bash
npm install
cd client && npm install && cd ..
cp server/.env.example server/.env   # add an AI provider key if you want enhancement
npm run dev
```

- Client: <http://localhost:5173> (Slide Deck Generator at `/slide-deck`)
- API: <http://localhost:3001/api/health>

If Puppeteer's Chromium download is blocked by npm's install-script policy, fetch it
manually: `npx puppeteer browsers install chrome`.

## Features (Slide Deck Generator)

- Paste Markdown or upload a `.md` file (max 5 MB)
- Automatic slide splitting on `---` rules, falling back to `#`/`##` headings; code-fence
  aware
- Sanitized rendering (`marked` + `DOMPurify`) — never trusts client- or model-supplied HTML
- Live preview with 3 themes (light/dark/gradient)
- AI enhancement (improve / expand / speaker notes) via any OpenAI-compatible provider, with
  per-slide and revert-all
- Full-screen presenter mode: arrow keys/Space/click to navigate, `N` for speaker notes, Esc
  to exit
- Export as PDF (one slide per page) or a self-contained interactive HTML file
  (keyboard-navigable, `#n` deep links), both with optional speaker notes

**AI data flow:** when enhancement is enabled, slide content is sent to the AI provider
configured in `server/.env` (OpenAI or any OpenAI-compatible endpoint). Nothing else — file
uploads, preview, themes, and export — leaves the server.

## Requirements

- Node.js ≥ 22 (the `test:server` script's glob CLI argument to `node --test` isn't reliably
  supported on Node 20)
- An API key for any OpenAI-compatible provider, only if you want AI enhancement (recipes
  for Ollama, OpenRouter, Google AI Studio, and Groq are in `server/.env.example`)

## Configuration

Copy `server/.env.example` to `server/.env`:

| Variable          | Default                 | Purpose                                            |
| ----------------- | ----------------------- | -------------------------------------------------- |
| `OPENAI_API_KEY`  | —                       | Unset disables AI enhancement                      |
| `OPENAI_MODEL`    | `gpt-4o-mini`           | Model used for enhancement                         |
| `OPENAI_BASE_URL` | OpenAI's API            | Point at any OpenAI-compatible provider            |
| `PORT`            | `3001`                  | Express server port                                |
| `CLIENT_ORIGIN`   | `http://localhost:5173` | Only browser origin allowed to call the API (CORS) |
| `RATE_LIMIT_MAX`  | `20`                    | Max `/enhance` + `/export` requests per IP/minute  |

Never commit `server/.env`.

## Scripts

| Command                | What it does                                     |
| ---------------------- | ------------------------------------------------ |
| `npm run dev`          | Server (nodemon, :3001) + client (Vite, :5173)   |
| `npm run dev:server`   | Server only                                      |
| `npm run dev:client`   | Client only                                      |
| `npm start`            | Server without reload                            |
| `npm test`             | Server (`node --test`) + client (`vitest`) tests |
| `npm run lint`         | ESLint across server and client                  |
| `npm run format`       | Prettier — rewrite files in place                |
| `npm run format:check` | Prettier — verify only (used in CI)              |

## API — Slide Deck (`/api/slide-deck/*`)

All routes return errors as `{ "error": "message" }`.

| Method | Endpoint   | Body                                                      | Returns                                               |
| ------ | ---------- | --------------------------------------------------------- | ----------------------------------------------------- |
| POST   | `/upload`  | multipart `file` (`.md`, ≤ 5 MB)                          | `{ "markdown": "..." }`                               |
| POST   | `/parse`   | `{ "markdown": "..." }`                                   | `{ "slides": [{ id, title, content, html, notes }] }` |
| POST   | `/render`  | `{ "markdown": "..." }`                                   | `{ "html": "..." }`                                   |
| POST   | `/enhance` | `{ slides, mode }` — mode: `improve`\|`expand`\|`notes`   | `{ slides }`                                          |
| POST   | `/export`  | `{ slides, format: "pdf"\|"html", theme, includeNotes? }` | file download                                         |

Plus `GET /api/health` → `{ "status": "ok", "enhancementAvailable": boolean }`.

## Project Structure

See `claude/PROJECT_PLAN.md` Section 3 for the full layout and the reasoning behind it (one
server/client with module boundaries per app, not separate deployables).

## Testing

```bash
npm test
```

Backend: `node --test`, 71 tests — parser, generator, deck export (real PDF generation via
Puppeteer), shared AI service (mocked provider, covering JSON-mode retry and error mapping),
preset registry, request validation, and the full API over real HTTP.

Frontend: Vitest + React Testing Library, 50 tests across every component — including
Presenter Mode's keyboard navigation and fullscreen lifecycle.

## Contributing

See `claude/AGENTS.md` for working rules and `claude/PROJECT_PLAN.md` for architecture and
build order. Conventional Commits; `feature/<name>`/`fix/<name>` branches merged to `main`
with `--no-ff`.

## Troubleshooting

See `RUNBOOK.md`.
