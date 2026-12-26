# Security

## Reporting

Use "Report a vulnerability" in the Security tab of the repository. Please do not open a public issue.

## Supported versions

The latest release.

## Names

Ochra is installed only from this repository. The unscoped npm name `ochra` is not ours:
never run `npx ochra` outside a project that depends on `@wwj1978/ochra`.

## Trust

`brand/brand.mjs` and `astro.config.mjs` are code and run on your machine; review them in pull requests.

## Known advisories

`npm audit` in a new site reports advisories in `domutils`, `css-select` and `css-what`, pulled in by
`astro` → `svgo` (reviewed 2026-12-26, Astro 7.5.3). They concern processing of hostile, deeply nested documents
at **build time**; nothing from these packages is shipped to visitors. Do not build SVG files from untrusted sources.
The accepted advisory IDs are listed in `test/e2e.mjs`; any other high or critical advisory fails the test.
Do not run `npm audit fix --force`: it downgrades Astro by two major versions.
