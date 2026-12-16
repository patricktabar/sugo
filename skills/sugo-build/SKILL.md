---
name: sugo-build
description: Implement production code and tests strictly from a FROZEN .sugo.md specification after validating it with sugo lint and sugo compile.
---

# Sugo Build

Generate or update production code and tests in `src/` strictly bound to a `FROZEN` `.sugo.md` contract.

## Gatekeeper Check (Mandatory)

1. Run `sugo lint <path-to-spec.sugo.md>` and `sugo compile <path-to-spec.sugo.md>`.

2. If either command fails (e.g. `status` is not `FROZEN` or `[TBD]` markers remain):

- **STOP immediately.** Do not create or modify any file in `src/`.
- Switch to `sugo-grill` to resolve the remaining `[TBD]` items with the user.

## Implementation Rules

1. **Chat Response Prefix:** Prefix chat responses with `🍝 [SUGO · BUILD]` when starting implementation in `src/` after `sugo compile` succeeds.

2. **Respect Scope:** Implement everything required by `GOAL`, `RULES`, `INVARIANTS`, and `EDGE_CASES`. Do NOT implement anything listed in `OUT_OF_SCOPE`.

3. **Enforce Invariants:** Translate every `NEVER` and `ALWAYS` invariant into explicit domain guards/validations and dedicated unit tests.

4. **Test Coverage:** Write automated tests covering:

- Every happy-path `WHEN / IF / THEN` rule.
- Every `ELSE` rejection path.
- Every `EDGE_CASES` scenario.
- Every `INVARIANTS` boundary condition.
