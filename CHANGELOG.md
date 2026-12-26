# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org).

## [Unreleased]

## [1.0.0] - 2026-12-26

First stable release. From here on, breaking changes to options, site data and exports need a new major version.

### Changed
- Agent guide: a complete `site.json` example, contact card details, system libraries for browser checks

## [1.0.0-alpha.5] - 2026-12-26

### Added
- `org` and `kind` for the contact card (#8)
- Icons found in `public/` are linked in the right order (#9). A site that added them itself should remove its own tags.
- `updated` in the site data becomes `lastmod` in the sitemap (#10)

### Fixed
- A site's own link class now wins over the brand link colour; the browser check measures the focused skip link (#11)
  Updating: link colours and underlines you wrote that were overridden until now take effect. Look at your links.


## [1.0.0-alpha.4] - 2026-12-26

### Added
- `src/data/site.mjs` as an alternative to `site.json`, for a site with its own content model (#7)

## [1.0.0-alpha.3] - 2026-12-26

### Added
- `homeLanguages` option and `alternates` on `Layout`: language versions for pages of your own (#3)
- `head` slot on `Layout`, `HeadExtra` component, `notFound` passed to `Footer` (#4)
- Contact card extras in `site.json` (`card`) and `@wwj1978/ochra/vcard` for own data (#5)
- `hreflang` links in the built-in sitemap
- `notFoundDescription` for the 404 page (#6)
- Issue forms and a documented path for requesting missing features

### Fixed
- Search engine verification files in `public/` no longer fail the build (#1)
- The 44x44 check accepts a small element whose clickable area is large enough (#2)



## [1.0.0-alpha.2] - 2026-12-26

### Added
- `urls: 'directory'` keeps addresses with a trailing slash
- `index: false` in `site.json` keeps a site out of search engines
- `image`, `imageAlt`, `type` and `jsonLd` on `Layout` for pages of your own
- `theme-color`, `color-scheme`, `og:locale`, sharing image size and safe-area padding

### Fixed
- A new CSP source directive passed through `csp` no longer blocks the site's own files

### Changed
- CI workflows, including the one in the site template, use `actions/checkout` v7 and `actions/setup-node` v7 (Node 24). Existing sites update their workflow file by hand.

## [1.0.0-alpha.1] - 2026-12-26

First public pre-release. Interfaces may still change before 1.0.0.

### Added
- Astro integration that renders pages, SEO, structured data and security headers from `site.json`
- `site.json` validation, HTML audit at build time, `ochra check [--browser]`
- Base styles: scales, typography, components
- Theme generator from a single brand file, with an enforced contrast check
- `ochra init` and `ochra brand`
- Minimal site template; component, page and CSP overrides
- Build stops with a plain message (file and field) on bad data, missing files or GPS in pictures
- Prompts and a guide for AI agents
- Unit, end-to-end and browser tests, secret scan, CI
