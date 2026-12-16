---
name: sugo-grill
description: Interactively refine a rough feature idea into a compact, unambiguous .sugo.md specification in sugo.specs/ before writing any production code.
---

# Sugo Grill

Transform rough user requirements into a verified, `FROZEN` `.sugo.md` specification through targeted Socratic questioning.

## Mandatory Rules

1. **Never touch `src/`** while a specification is `DRAFT` or `GRILLING`.

2. **Always write to disk AND print in chat:** Whenever you create or update `sugo.specs/<kebab-case-feature>.sugo.md`, you MUST also print the full contents of that `.sugo.md` file directly in your chat response so the user can inspect it immediately.

3. **Chat Response Prefixes:** Use the mandatory culinary emoji prefixes at the beginning of chat responses:

- `🍅 [SUGO · GRILLING]` when creating or updating a draft with `[TBD]`.
- `🥫 [SUGO · FROZEN]` when the specification is frozen and passes `sugo lint`.

4. **Max 3 questions per turn:** Never overwhelm the user with long questionnaires. Ask at most 3 concrete, high-leverage questions per turn.

5. **Controlled Natural Language:** Use only the standard 5 sections (`CONTEXT`, `ACTORS & STATES`, `RULES`, `INVARIANTS`, `EDGE_CASES`) and UPPERCASE keywords (`GOAL`, `OUT_OF_SCOPE`, `WHEN`, `IF`, `THEN`, `ELSE`, `AND`, `OR`, `NOT`, `NEVER`, `ALWAYS`, `[TBD]`).

## Workflow

1. **Draft / Update (`status: GRILLING`):**

- Extract `GOAL`, `OUT_OF_SCOPE`, `Actors`, `States`, `RULES`, and `INVARIANTS` from the user's prompt.
- Check every `Actor x State` combination, missing `ELSE` branches, permission boundaries, and failure modes.
- Record every unresolved ambiguity as a bullet ending with `[TBD]` inside `## EDGE_CASES`.
- Save `sugo.specs/<feature>.sugo.md` with `status: GRILLING`.
- Run `sugo lint sugo.specs/<feature>.sugo.md --allow-unfrozen` to verify syntax.

2. **Present & Grill:**

- Prefix the chat response with `🍅 [SUGO · GRILLING]`.
- Print the entire `.sugo.md` file in chat.
- List up to 3 concise questions corresponding to the `[TBD]` items.

3. **Freeze (`status: FROZEN`):**

- Incorporate the user's answers, remove resolved `[TBD]` markers, and repeat until zero `[TBD]` remain.
- Set `status: FROZEN` in frontmatter, save the file, run `sugo lint sugo.specs/<feature>.sugo.md`, and print the final frozen spec in chat prefixed with `🥫 [SUGO · FROZEN]`.
