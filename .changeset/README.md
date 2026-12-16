# Changesets

Every pull request that changes the published package (`src/`, `skills/`, `scripts/build.ts`, `package.json`, `tsconfig.json`) must add a changeset.

```bash
bunx changeset add        # interactive
bunx changeset add --empty # for docs/tests/tooling-only changes
```

A changeset is a Markdown file in this folder:

```markdown
---
"@patricktabar/sugo": minor
---

Short description of the user-visible change.
```

Bump types: `patch` (fixes), `minor` (features, while < 1.0.0), `major` (breaking changes). Merging the "Version Packages" PR publishes the new version to npm and creates the GitHub release.
