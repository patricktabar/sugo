# AGENTS.md

Sugo (`@patricktabar/sugo`) is a zero-runtime-dependency TypeScript CLI for Spec-Driven Development with coding agents.
It validates compact `.sugo.md` specs (`sugo lint`), compiles FROZEN specs to deterministic JSON IR (`sugo compile`), and bootstraps consumer repos with skills and a governance gate (`sugo init`).
The package is developed with Bun and ships a Node-compatible ESM CLI (`dist/cli.js`).

## Commands

- `bun install` — install dev dependencies.
- `bun run check` — typecheck (`tsc --noEmit`).
- `bun run build` — bundle `src/cli.ts` to `dist/cli.js` via `scripts/build.ts`.
- `bun test` — run the test suite (`tests/sugo.test.ts`).
- `bun run dev -- lint <file>` — run the CLI from source.
- `bunx changeset add` — add a changeset (`--empty` for changes that need no release); every PR changing `src/`, `skills/`, `scripts/build.ts` or `package.json` needs one.

## Module map

- `src/cli.ts` — argument parsing, banner, help, console/JSON rendering, exit codes.
- `src/parser.ts` — `.sugo.md` grammar, rule parsing, diagnostics emitted during parse, and `toIR`.
- `src/linter.ts` — E01–E09 diagnostics, `ERROR_NAMES`, `allowUnfrozen` downgrade rules.
- `src/init.ts` + `src/templates.ts` — idempotent consumer bootstrap, governance block injection, skill copying.
- `skills/` — single source of truth for the three SKILL.md files, copied at runtime by `sugo init`.
- `scripts/build.ts` — dev-only build script (may use `Bun.*`).

## Rules

- `src/` imports only `node:*` builtins and local modules; never use `Bun.*` in `src/`.
- Zero runtime dependencies: `dependencies` stays absent; dev tooling only in `devDependencies`.
- Grammar or diagnostic changes must update `src/parser.ts`, `tests/sugo.test.ts`, `docs/spec-format.md`, and `docs/syntax-guide.md` together.
- Error codes live only in `ERROR_NAMES` in `src/linter.ts`.
- IR key order is part of the contract: `version, source, meta, context, actors, states, rules, invariants, edgeCases`, and rule keys `raw, when, if, then, else, always`.
- All repository communication is English: CLI output, skills, README, `docs/`, and `AGENTS.md`. Domain text inside example specs may stay Italian or English.
- Never edit `dist/` by hand; rebuild with `bun run build`.
- `specs/` is gitignored source material: do not commit or delete it.
- Releases are driven by Changesets: never edit `package.json` `version`, `CHANGELOG.md` or git tags by hand; the `Release` workflow does it.
- After any behavior change run `bun run check && bun test` and the Node smoke test `node dist/cli.js --help`.
<!-- sugo:start -->
## Spec-Driven Workflow (Sugo)

- Before creating or modifying production code in `src/` for any new feature or behavioral change:

1. Check if a corresponding specification exists in `sugo.specs/<feature>.sugo.md` with `status: FROZEN`.

2. If the specification does not exist, is in `DRAFT` or `GRILLING`, or contains any `[TBD]` markers, **do not write code in `src/`**. Activate the `sugo-grill` skill first, write/update the `.sugo.md` file, print its full content in chat, and ask concise clarifying questions until all `[TBD]` items are resolved and the spec is `FROZEN`.

3. Before implementing, run `sugo lint` and `sugo compile <file>` (or invoke `sugo-build`) to verify the specification passes all checks.
<!-- sugo:end -->
