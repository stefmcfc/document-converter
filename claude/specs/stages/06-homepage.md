# Stage 6 — Homepage

**Status:** 📋 Planned, not started.

## Summary

Thin navigation layer in front of both apps — deliberately not deeply coupled to either, so a
third app (or splitting one out to its own repo later) stays cheap (`PROJECT_PLAN.md` §1).
Replaces the current placeholder `Home.jsx`, which only links to Slide Deck and is explicitly
commented in the code as temporary.

## Planned delivery

- `client/src/Home.jsx` — links to both `/slide-deck` and `/document-converter`.
- A client test covering that both links render and navigate correctly.

## Acceptance criteria (EARS)

1. THE homepage SHALL link to both the Slide Deck Generator and the Document Converter. [A]
2. THE homepage SHALL NOT import or depend on either app's internal components or state — a
   navigation layer only. [M — code review]
3. WHEN either link is activated, THE client router SHALL navigate to that app without a full
   page reload. [A]

## Notes

- No server changes expected — this is client-only.
- Must not start before stage 5 ships, per `PROJECT_PLAN.md` §11's build order and
  `AGENTS.md`'s "stop and check in between stages" rule.
