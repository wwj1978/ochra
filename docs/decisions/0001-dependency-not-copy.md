# 0001: Sites depend on Ochra, they do not copy it

Status: accepted, 2026-12-26

**Context.** Copies of a design system in several repositories drift apart.

**Decision.** A site pins a tagged release tarball as a dependency. Only the starter files are copied,
once, and belong to the site. No npm registry publication for now. No branches per site.

**Consequences.** Updates are a one-line change. Template improvements must be applied by hand.
