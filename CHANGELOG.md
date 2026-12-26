# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org).

## [Unreleased]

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
