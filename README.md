<p align="center">
  <img src="./assets/sugo-logo-en.jpg" alt="@patricktabar/sugo — Just the sauce, no fluff." width="720" />
</p>

# @patricktabar/sugo

**Just the sauce, no fluff.** A micro-framework for Spec-Driven Development with AI agents: compact specs in Controlled Natural Language (`.sugo.md`), mandatory Socratic questioning (`sugo-grill`), and deterministic validation (`sugo lint` / `sugo compile`).

## Why Sugo?

Existing Spec-Driven Development approaches often fall into two extremes:

- **Too verbose** (GitHub Spec Kit, BMAD, Kiro): they generate hundreds of lines across multiple Markdown files, moving the bottleneck from writing code to manually reviewing walls of text.
- **Too formal** (Lean 4, TLA+, Quint): very powerful, but equivalent to writing the software twice in two different languages.

**Sugo** sits right in the middle:

- **A single compact file (30–50 lines)** in `sugo.specs/<feature>.sugo.md`.
- **A few UPPERCASE English keywords** (`GOAL`, `OUT_OF_SCOPE`, `WHEN`, `IF`, `THEN`, `ELSE`, `NEVER`, `ALWAYS`, `[TBD]`) readable in 10 seconds by humans and checkable by a static linter.
- **Mandatory grill-first:** the agent does not touch `src/` until it has questioned ambiguous requirements and moved the spec from DRAFT / GRILLING to FROZEN.

## Quick Start

Direct execution without a global install:

```bash
bunx @patricktabar/sugo init
# or
npx @patricktabar/sugo init
```

Install as a devDependency in the project:

```bash
bun add -d @patricktabar/sugo
# or
pnpm add -D @patricktabar/sugo
```

## Workflow in 3 Steps

A specification's lifecycle follows these phases: **🍅 GRILLING** ➔ **🥫 FROZEN** ➔ **🍝 BUILD**

### 1. Initialize the repository (sugo init)

```bash
sugo init
```

The command is idempotent and prepares the consumer project:

- Creates the `sugo.specs/` directory.
- Installs the 3 skills in `.agents/skills/` (`sugo-init`, `sugo-grill`, `sugo-build`).
- Injects the delimited governance block (`<!-- sugo:start -->` ... `<!-- sugo:end -->`) into `AGENT.md` (or `AGENTS.md` / `CLAUDE.md`).

### 2. Grill and freeze the specification (sugo-grill)

Write your rough idea in chat (or invoke `/sugo-grill`). The agent:

- Creates or updates `sugo.specs/<feature>.sugo.md` with initial status 🍅 GRILLING.
- Prints the entire file in the chat response for immediate review.
- Flags ambiguities with `[TBD]` and asks at most 3 targeted questions at a time.
- When all `[TBD]` are resolved, sets the status to 🥫 FROZEN and validates with `sugo lint`.

### 3. Compile and generate code (🍝 BUILD / sugo-build)

Specification check via linter:

```bash
$ sugo lint sugo.specs/chiusura-commessa.sugo.md
✔ [SPEC] chiusura-commessa.sugo.md
   status: 🥫 FROZEN
   tbd: 0 remaining
   invariants: 2 verified
✨ Ready for 🍝 BUILD
```

Compilation and code generation:

```bash
sugo compile sugo.specs/chiusura-commessa.sugo.md
```

The agent (or the `sugo-build` skill) checks that the spec is `FROZEN` and free of `[TBD]`, extracts the JSON IR, and implements production code and tests in `src/` strictly following `GOAL`, `OUT_OF_SCOPE`, `RULES`, `INVARIANTS`, and `EDGE_CASES`.

## Just Talk: How Sugo Runs Without Commands 🗣️🤖

You never have to type `sugo ...` in a prompt — just describe the feature in plain language and let the agent do the cooking. 👨‍🍳 Sugo activates itself through three layers the coding agent already reads:

- 🛡️ **Governance gate** — `sugo init` injects a `<!-- sugo:start --> ... <!-- sugo:end -->` block into `AGENTS.md` (or `AGENT.md` / `CLAUDE.md`). The agent reads it automatically and learns: before touching `src/` for a new feature or behavior change, check `sugo.specs/<feature>.sugo.md` for `status: FROZEN`; if it is missing, in `DRAFT` / `GRILLING`, or has `[TBD]`, stop and activate `sugo-grill` first.
- 🧩 **Agentic Skills** — `sugo init` installs `sugo-init`, `sugo-grill`, and `sugo-build` in `.agents/skills/`. Skill-capable agents auto-select them from their `SKILL.md` descriptions: `sugo-grill` drafts and freezes the spec (🍅 → 🥫), while `sugo-build` refuses `src/` edits until `sugo lint` and `sugo compile` pass, then implements from the JSON IR (🍝).
- 🚦 **Deterministic backstop** — `sugo lint` in a pre-commit hook or CI (see [Git hooks and CI integration](docs/ci-and-hooks.md)) plus the `sugo compile` gate catch any drift even if the agent ignores the instructions.

**What you actually do:**

1. 🧑‍🍳 **Once**: install the package and run `sugo init` (or ask the agent to do it via the `sugo-init` skill, or commit `.agents/skills/` and the governance block into your repo template).
2. 💬 **Every day**: tell the agent what you want — e.g. *"Add job closing: the owner can close it only if confirmed by the client and with at least one recorded entry."* The agent runs `sugo lint`, `sugo compile`, and the skills behind the scenes; you never type a CLI command.

Two small things to make the magic work ✨:

- Make `sugo` reachable from the agent's shell (global link, devDependency, or `bunx @patricktabar/sugo ...`).
- Use an agent that auto-discovers `.agents/skills/` (or link the skills into its own skills directory).

## Example `.sugo.md` File

```markdown
---
id: COMM-04
title: Chiusura Commessa
status: FROZEN
---
## CONTEXT
- GOAL: Permettere al Titolare di chiudere una commessa completata consolidando i dati.
- OUT_OF_SCOPE: Fatturazione fiscale e invio PEC.
## ACTORS & STATES
- Actors: Titolare, Collaboratore
- States: Draft -> InProgress -> InReview -> Completed
## RULES
- WHEN Collaboratore registra una voce
IF state is Draft or InProgress
THEN incrementa voci registrate
AND ALWAYS salva autore e timestamp.
- WHEN Titolare chiude la commessa
IF state is InProgress and client confirmed and entries > 0
THEN set state to Completed
ELSE reject with missing requirement reason.
## INVARIANTS
- NEVER allow Collaboratore to change state.
- NEVER modify a Completed job.
## EDGE_CASES
- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.
- WHEN Titolare riapre una commessa IF state is Completed and closed less than 24h ago THEN set state to InReview.
```

## CLI Commands

| Command | Description |
| --- | --- |
| `sugo init [dir]` | Initializes `sugo.specs/`, copies the skills, and updates `AGENT.md` idempotently. |
| `sugo lint [path]` | Validates syntax, sections, absence of `[TBD]`, and `FROZEN` status. Flags: `--allow-unfrozen`, `--json`. |
| `sugo compile <file>` | Validates the file and extracts the deterministic JSON IR for code and test generation. |

## Documentation

- [Installation and first run](docs/getting-started.md)
- [Practical daily workflow guide](docs/workflow.md)
- [Grilling by example: from a rough prompt to a FROZEN spec](docs/grilling-example.md)
- [.sugo.md keyword guide](docs/syntax-guide.md)
- [.sugo.md format, diagnostics and IR schema](docs/spec-format.md)
- [Git hooks and CI integration](docs/ci-and-hooks.md)
- [FAQ](docs/faq.md)

## Development

```bash
git clone https://github.com/patricktabar/sugo.git
cd sugo
bun install
bun run check
bun run build
bun test
bun link
```

### Releasing

Versions and changelogs are managed by [Changesets](https://changesets.dev). Every pull request that changes the published package adds a changeset (`bunx changeset add`); a bot comments on the PR whether one is present. Merging to `main` opens a "Version Packages" pull request, and merging that one publishes the new version to npm (trusted publishing) and creates the GitHub release.

Repository conventions are described in [AGENTS.md](AGENTS.md).

## License

MIT © Patrick Tabarelli
