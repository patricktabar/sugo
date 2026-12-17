# Practical Daily Workflow Guide

## Phase 1: From Prompt to Specification (🍅 GRILLING)

You do not have to write `.sugo.md` files by hand from scratch. Open your coding agent's chat and describe the feature in natural language: *"I want to add job closing: the owner can close it only if confirmed by the client and with at least one recorded entry. The collaborator cannot close it."*

The agent (guided by the gate in AGENT.md and the sugo-grill skill):

- Creates `sugo.specs/chiusura-commessa.sugo.md` with status: 🍅 GRILLING.
- Prints the entire file content directly in the chat response.
- Highlights unspecified cases with `[TBD]` in the `## EDGE_CASES` section and asks you **at most 3 crisp questions**.

See [Grilling by example](grilling-example.md) for a complete transcript of this exchange.

## Phase 2: Clarification and Sealing (🍅 GRILLING -> 🥫 FROZEN)

Answer the questions in chat with short, direct sentences. The agent updates `sugo.specs/chiusura-commessa.sugo.md`, removes the `[TBD]` markers, sets status: 🥫 FROZEN, runs `sugo lint`, and shows you the frozen file. The [grilling example](grilling-example.md) shows the answers and the resulting FROZEN file.

## Phase 3: Contract-Guided Implementation (🍝 BUILD / sugo-build)

Once the file is 🥫 FROZEN, ask the agent to implement it (or invoke `/sugo-build`):

- The agent runs `sugo lint sugo.specs/chiusura-commessa.sugo.md` and `sugo compile sugo.specs/chiusura-commessa.sugo.md`.
- It generates production code and unit tests in `src/` respecting every RULE, INVARIANT, and EDGE_CASE, without implementing anything listed in OUT_OF_SCOPE.

## Phase 4: Modifying an Existing Feature

When you need to change the behavior of an already implemented feature:

- Ask in chat to update the spec (e.g. `/sugo-grill update chiusura-commessa: ...`).
- The agent sets status: 🍅 GRILLING, updates the `.sugo.md`, clarifies any new `[TBD]`, moves it back to 🥫 FROZEN, and finally updates code and tests in `src/`.
