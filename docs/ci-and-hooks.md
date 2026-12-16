# Git Hooks and CI Integration

You can use `sugo lint` as an automatic gate before every commit or pull request to prevent pushing code with specs still in GRILLING or with unresolved `[TBD]` markers.

## Git pre-commit hook

Add to `.git/hooks/pre-commit` (or via Lefthook / Husky):

```sh
#!/bin/sh
bunx @patricktabar/sugo lint
```

## GitHub Actions (.github/workflows/sugo-lint.yml)

```yaml
name: Sugo Spec Lint

on: [push, pull_request]

jobs:
  lint-specs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bunx @patricktabar/sugo lint
```
