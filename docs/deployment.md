# Deployment to Cloudflare Pages

Cloudflare recommends Workers for new projects; Ochra currently supports and tests Pages only
(see [decision 0002](decisions/0002-pages-first.md)). Dashboard labels change; check the current Cloudflare
documentation if something does not match.

1. Push the repository to GitHub.
2. Cloudflare → Workers & Pages → Create → **Pages** → Connect to Git.
3. Preset Astro, build command `npm run build`, output directory `dist`. Node comes from `.nvmrc`.
4. Open the `*.pages.dev` preview and check it.
5. Pages project → Custom domains → add your domain.

## Domain

- **Subdomain, DNS elsewhere:** add a `CNAME` pointing to `<project>.pages.dev` at your DNS provider,
  after adding the domain in the Pages project.
- **Apex domain:** the DNS zone must be on Cloudflare. Before changing name servers, compare all records,
  especially `MX`, SPF, DKIM and DMARC, so that mail keeps working.

## Before going live

- `npm run check` passes
- The generated security headers are present (`curl -sI https://your-domain`)
- No Content Security Policy errors in the browser console

Browser checks run in GitHub Actions (`.github/workflows/check.yml`). A failing workflow does not stop
the Pages deployment by itself: check it before merging, or protect the branch.

## Rollback

Pages keeps earlier deployments; you can roll back to one in the dashboard, or revert the commit.
