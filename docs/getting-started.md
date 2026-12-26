# Getting started

Requirements: Node 24, npm, a Git repository, a Cloudflare account.

## New site

```sh
npm exec --yes --package=https://github.com/wwj1978/ochra/archive/refs/tags/v1.0.0-alpha.5.tar.gz -- ochra init .
npm install
npm run dev
```

`init` never overwrites your files. An existing `README.md` or `.editorconfig` is kept, `.gitignore` is merged.
Any other clash stops it before anything is written.

`npm audit` lists some advisories for build-time tools; see `SECURITY.md` in the package before acting.
Never run `npm audit fix --force`.

## What belongs to whom

| Yours (edit freely) | Ochra's (in `node_modules`) |
|---|---|
| `brand/`, `src/data/`, `src/assets/`, `src/styles/site.css`, `public/`, config files | layout, pages, SEO, styles, headers, validation, checks, these docs |

## Updating

1. Read the changelog of the new version.
2. Change the tag in the `@wwj1978/ochra` address in `package.json`.
3. `npm install && npm run build`, check the preview, commit `package.json` and `package-lock.json`.

Layout, SEO and checks arrive with the update, so the look can change: check the preview.
The few files copied by `init` (config, workflow, `AGENTS.md`) are yours and are not updated.

To roll back, revert the commit.
