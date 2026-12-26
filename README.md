# Ochra

An accessible design system and site starter for Cloudflare Pages, built to be driven by AI coding agents.

[Polski](README.pl.md)

## What you get

- A personal or business card site: links, contact, 404, sitemap, `robots.txt`, `llms.txt`, optional vCard
- One or more languages
- Light and dark themes from one brand file; the build fails when contrast is too low
- Self-hosted fonts, no tracking, a strict Content Security Policy
- Validation, an HTML audit on every build and browser checks, all updated with the package
- Instructions that an AI agent can follow

## Quick start with an agent

1. Create an empty repository and open it in your coding agent.
2. Paste [`prompts/new-site.md`](prompts/new-site.md) and answer its questions.

## Quick start by hand

Requires Node 24.

```sh
npm exec --yes --package=https://github.com/wwj1978/ochra/archive/refs/tags/v1.0.0-alpha.2.tar.gz -- ochra init .
npm install
npm run dev
```

Your site depends on a tagged version of Ochra. Updating means changing that tag; your own files are not touched.

## Documentation

| Topic | File |
|---|---|
| Getting started and updating | [docs/getting-started.md](docs/getting-started.md) |
| Guide for agents | [docs/agent-guide.md](docs/agent-guide.md) |
| Brands and tokens | [docs/brands.md](docs/brands.md) |
| Components and fonts | [docs/components.md](docs/components.md) |
| Deployment | [docs/deployment.md](docs/deployment.md) |
| Updating with an agent | [prompts/update.md](prompts/update.md) |
| Decisions | [docs/decisions/](docs/decisions/) |

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [MIT licence](LICENSE)
