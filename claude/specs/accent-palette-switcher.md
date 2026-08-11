# Accent palette switcher (spec)

Look-and-feel work — treated more loosely than the usual spec: scope and mechanism are
locked below, but exact visual feel (hover weights, dropdown placement/styling) is expected to
get tuned by eye once it's running, not nailed down here. `AGENTS.md`'s EARS-tagged acceptance
criteria are still used, but kept short — this isn't a place to formalize every pixel.

## 1. Motivation

The app's UI chrome (buttons, links, selected/hover states, focus outlines) currently
hardcodes one blue (`#2563eb`) throughout `index.css`. First step toward user-customizable
styling (`claude/ROADMAP.md`): let the user pick an accent palette from a small fixed set,
applied instantly across every page, no reload.

This is deliberately narrow — it re-colors the existing two-tone accent system (a solid
color + a pale tint of it), not a full light/dark mode or a redesign of neutrals/backgrounds.
See Out of Scope.

## 2. Palettes

Ten fixed palettes — eight hand-picked to a light/dark rule (light = a pale background/color
pair, dark = the color as background + white text), plus grey and today's existing blue as
"Default". Three of the eight (orange, amber, green) were darkened to clear WCAG AA contrast at
normal-text weight against white — same hue, just deeper.

| id        | Name    | `accent`  | `accent-soft` |
| --------- | ------- | --------- | ------------- |
| `default` | Default | `#2563EB` | `#EFF6FF`     |
| `teal`    | Teal    | `#0F7A82` | `#D2FAF7`     |
| `blue`    | Blue    | `#2653EB` | `#DCE7FD`     |
| `purple`  | Purple  | `#8B2FD1` | `#F1E5FC`     |
| `pink`    | Pink    | `#D6266E` | `#FCE4F1`     |
| `red`     | Red     | `#DC2626` | `#FCE1DE`     |
| `orange`  | Orange  | `#BE490A` | `#FDEAD1`     |
| `amber`   | Amber   | `#966C09` | `#FDF3C6`     |
| `green`   | Green   | `#177D42` | `#DBF6E3`     |
| `grey`    | Grey    | `#4B5563` | `#ECEDF0`     |

`default` reproduces today's exact colors — selecting it (or never opening the picker) must
look identical to the app before this feature existed.

Each palette contributes exactly two authored colors. Everything else is derived at apply
time:

- **Solid/primary usage** (buttons, selected pill fills): `accent` background, white text —
  this is the box's "dark" variant, and already matches the app's existing primary-button
  pattern.
- **Pale/secondary usage** (secondary buttons, unselected pill hover, selected-pill tint):
  `accent-soft` background, `accent` text — the box's "light" variant, already matches the
  app's existing secondary-button pattern.
- **Hover-darken** (primary button hover, mirrors today's `#2563eb` → `#1d4ed8`): computed at
  selection time as `accent` mixed 15% toward black, stored as a third custom property rather
  than hand-authored per palette.

Contrast check (WCAG AA, `accent` vs. white / vs. its own `accent-soft`): all ten clear 4.5:1
against white; all ten clear 3:1 against their own `accent-soft` (the relevant threshold there,
since every current accent-on-soft usage in the app is bold/pill-labeled text, never
long-form body copy).

## 3. Mechanism

- `client/src/shared/palettes.js` — exports the table above as data (`id`, `name`, `accent`,
  `accentSoft`), plus `DEFAULT_PALETTE_ID = 'default'`.
- `client/src/shared/PaletteSwitcher.jsx` — a `<select>` (or equivalent) listing all ten by
  name. On change: computes `--ui-accent`, `--ui-accent-soft`, `--ui-accent-hover` (the
  darkened mix) and sets them on `document.documentElement.style`; persists the chosen `id` to
  `localStorage` (client-only — no server persistence, per `PROJECT_PLAN.md` §1). On mount,
  reads `localStorage` (falling back to `default`) and applies the same way, so a reload keeps
  the choice without a flash of the wrong palette.
- Named `--ui-accent*`, not `--accent`, deliberately distinct from Slide Deck's existing
  per-deck `--accent` (`themes.css`, scoped to `.slide-preview.theme-*`) — the two are
  unrelated concepts (app chrome vs. deck content color) that happen to share a word; giving
  them different custom-property names avoids relying on CSS cascade scoping to keep them
  apart, which would work but reads as implicit rather than explicit.
- `client/src/shared/AppShell.jsx` — a thin wrapper rendered once in `main.jsx`, around (not
  inside) the existing `<Routes>`: a slim top bar holding `<PaletteSwitcher>`, plus whatever
  else it needs to not look bare (app name/home link is reasonable — left to feel once it's
  built). Every route already renders under this one wrapper, so "visible on all pages" falls
  out of where it's mounted rather than needing per-page wiring.
- `index.css`'s ~19 hardcoded occurrences of `#2563eb` / `#1d4ed8` / `#eff6ff` become
  `var(--ui-accent)` / `var(--ui-accent-hover)` / `var(--ui-accent-soft)` respectively —
  links, buttons (primary/secondary), focus outlines, selected/hover pill states
  (`.theme-option-current`, `.style-preset-selector button[aria-checked='true']`,
  `.mode-selector button[aria-checked='true']`, `.slide-nav button[aria-selected='true']`),
  and `.slide-preview h2`'s _default_ (unthemed) color.

## 4. Out of scope

- Full light/dark mode (page backgrounds, panel surfaces, body text color) — a separate,
  larger `claude/ROADMAP.md` item. This pass only re-colors the existing accent system.
- Slide Deck's own per-slide `light`/`dark`/`gradient` deck themes (`themes.css`,
  `server/apps/slideDeck/exportService.js`'s `deck-theme` preset) — untouched. Deck content
  color and app chrome color are independent choices.
- Document Converter's style presets (`formal-report`/`compact-outline`) — typography only,
  untouched.
- Free-form custom colors (a color picker instead of a fixed list) — a fixed set of ten is the
  "start" the user asked for; open-ended customization is the existing, separate ROADMAP item.
- Server changes of any kind — this is 100% client-side.

## 5. Acceptance criteria (EARS)

1. THE palette switcher SHALL be visible on the homepage and on every step of both apps. [A]
2. WHEN a palette is selected, THE app SHALL re-color buttons, links, focus outlines, and
   selected/hover pill states across the current page immediately, without a reload. [A]
3. WHERE no palette has been chosen yet (first visit), THE app SHALL render identically to how
   it looked before this feature existed (the `default` palette). [A]
4. THE chosen palette SHALL persist across in-app navigation and across a page reload, via
   `localStorage`. [A]
5. Selecting a palette SHALL NOT change Slide Deck's per-slide deck theme colors
   (`light`/`dark`/`gradient`) or Document Converter's style-preset typography. [A]
6. Every palette's `accent` SHALL meet WCAG AA contrast (≥4.5:1) against white and (≥3:1)
   against its own `accent-soft`. [A — computed, not visually judged]

## Delivered (2026-08-11)

Built as specced, no deviations. `client/src/shared/palettes.js` (data + `hoverColor`
derivation), `PaletteSwitcher.jsx` (`<select>`, `localStorage`-backed, applies via
`useLayoutEffect` to avoid a flash of the wrong palette on load), and `AppShell.jsx` (thin top
bar: home link + switcher), mounted once around `<Routes>` in `main.jsx`. `index.css`'s 19
hardcoded accent occurrences now reference `var(--ui-accent{,-soft,-hover})`, with `:root`
fallbacks matching today's original blue so nothing regresses before the switcher's effect
runs.

11 new client tests (`palettes.test.js`, `PaletteSwitcher.test.jsx`, `AppShell.test.jsx`) —
client total 81 → 92. Full suite (124 server + 92 client) green, lint clean.

Verified end-to-end against the live dev server with Puppeteer, not just unit tests: selecting
a palette re-colors the homepage instantly; the choice survives navigating into an app and a
full page reload (`localStorage` + `--ui-accent` read back via `getComputedStyle`); on Slide
Deck's style step, the selected theme pill and slide-nav tab pick up the app palette (green)
while the deck's own `Light` theme heading color stays its own blue, confirming EARS 5's
isolation holds in practice, not just in the CSS source; Document Converter's style-preset
pills and primary button correctly took the Amber palette with typography unaffected.

### Follow-up (2026-08-11): page background + unselected-pill hover contrast

Two fixes from user feedback after trying it live:

- **`body`'s background now uses `accent-soft`** too, so the palette shows up behind the
  panels/cards, not just inside them — this is what made the colors feel underused at first.
  `default`'s `accentSoft` changed from `#EFF6FF` (originally just the button-hover tint) to
  `#F5F6FA` (today's actual page background), so selecting `default` still reproduces the
  exact original look — EARS 3 still holds, just against the real value it needs to match now
  that `accentSoft` has a second job.
- **Unselected pills (`style-preset-selector`, `mode-selector`, `slide-nav` tabs) turned
  unreadable on hover** — dark-on-dark. They never set their own hover background, so they
  fell back to the generic `button:hover` dark fill while keeping their own resting dark text
  color, which nothing overrode. Fixed with `color: #ffffff` on hover, explicitly excluding the
  selected/checked state (which already has its own pale, not dark, hover background and would
  have gone white-on-pale otherwise). Caught a second instance of the same bug one level deeper
  while verifying — the pill's description `<span>` has its own literal gray color that the
  button-level fix doesn't reach — fixed the same way.

No test added for the hover fix itself: jsdom (Vitest's DOM) doesn't apply real `:hover`
pseudo-class CSS during simulated interaction, so a component test can't observe it
meaningfully — verified with real hover via Puppeteer instead, screenshots confirmed.

Full suite (124 server + 92 client) still green, lint clean, after both fixes.
