# Contributing

Requirements: Node 24 and network access.

```sh
npm ci
npm run check
```

Browser tests (also run in CI):

```sh
npx playwright install chromium
OCHRA_BROWSER=1 NODE_PATH="$PWD/node_modules" npm run test:e2e
```

1. Missing something? Open a [feature request](https://github.com/wwj1978/ochra/issues/new/choose); open one before large changes.
   A feature belongs in the package when more than one site could use it, or when it concerns accessibility,
   SEO or security. What is specific to one site stays in that site.
2. Branch from `main`, one topic per pull request.
3. Add a `CHANGELOG.md` entry for every user-visible change.
4. Keep the repository generic: no personal data, private domains or third-party assets.

Versioning follows [SemVer](https://semver.org). Breaking: removing or renaming a `--ds-*` token, a `ds-` class,
a `site.json` field, a component name, a brand key or a CLI command; raising the required Node or Astro
major version.
