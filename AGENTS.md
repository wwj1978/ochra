# Instructions for agents working on Ochra itself

(Building a site *with* Ochra is described in `docs/agent-guide.md`.)

## Map
`integration/` Astro integration · `components/`, `pages/` rendering · `system/` styles · `lib/` theme and checks ·
`bin/` CLI · `brands/` example brand · `template/` files copied into a new site ·
`prompts/` · `docs/` · `test/`

## Rules
- Public repository: no personal data, private domains, secrets or third-party assets.
- Keep it generic. Nothing in `system/` or `template/` may assume a particular owner.
- Rules, rendering and checks live in the package; a site holds only data and choices.
- Add a runtime dependency only with a written reason (now: fonts, `parse5` for the HTML audit, and `sharp` to strip metadata from the contact card photo).
- Every user-visible change goes into `CHANGELOG.md`. Decisions go into `docs/decisions/`.
- After changing `brands/starter.mjs` run `npm run brand`.
- Before committing: `npm run check` (needs Node 24 and network access).
  Browser checks are described in `CONTRIBUTING.md`.
