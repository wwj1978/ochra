# 0004: Rules and rendering in the package, data and choices in the site

Status: accepted, 2026-12-26

**Context.** With layout and SEO copied into each site, fixes never reached existing sites.

**Decision.** An Astro integration renders the pages and runs the checks. A site holds content, brand,
assets and overrides.

**Consequences.** An update can change how a site looks, so SemVer covers layout, component names and
`site.json`. A replaced component stops receiving updates. Astro is a peer dependency pinned by the template.
