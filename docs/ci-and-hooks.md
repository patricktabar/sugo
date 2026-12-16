# Integrazione con Git Hooks e CI

Puoi usare sugo lint come gate automatico prima di ogni commit o pull request per impedire che codice venga pushato con specifiche ancora in GRILLING o con [TBD] irrisolti.

## Git pre-commit hook

Aggiungi in .git/hooks/pre-commit (o tramite Lefthook / Husky):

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
