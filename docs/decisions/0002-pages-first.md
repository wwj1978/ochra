# 0002: Cloudflare Pages as the supported target

Status: accepted, 2026-12-26

**Context.** Cloudflare recommends Workers with static assets for new projects. Pages is not announced as
deprecated. Workers custom domains need the DNS zone on Cloudflare; Pages also serves a subdomain
through a `CNAME` at an external DNS provider.

**Decision.** Support and test Pages. It works for owners whose DNS is elsewhere and needs no
configuration file beyond the dashboard settings.

**Consequences.** Workers is not supported yet. The build output is static and uses `_headers` and
`404.html`, so support can be added later.

Sources: [Pages](https://developers.cloudflare.com/pages/),
[migrating from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/).
