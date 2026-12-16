# Frequently Asked Questions

## Do I need to create a spec for a small CSS fix or refactoring?

No. The block in AGENT.md activates Sugo only for new features or behavioral changes to application logic in `src/`.

## Can I write descriptions in Italian and use English keywords?

Yes, that is the recommended way: structural keywords (`WHEN`, `IF`, `THEN`, `ELSE`, `NEVER`, `ALWAYS`, `GOAL`, `OUT_OF_SCOPE`, `[TBD]`) stay in UPPERCASE English for the deterministic parser, while the application domain can be in Italian or English.

## Where are specifications stored?

Always in the `sugo.specs/` folder at the project root, so they never interfere with `specs/` folders used by test runners or OpenAPI generators.
