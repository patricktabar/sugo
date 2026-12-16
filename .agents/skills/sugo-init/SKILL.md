---
name: sugo-init
description: Initialize the Sugo Spec-Driven Development workflow in the current repository by creating sugo.specs/, installing Sugo skills, and injecting the governance gate into AGENT.md.
---

# Sugo Init

Use this skill when the user asks to initialize or set up Sugo in a repository.

## Steps

1. Run `bunx @patricktabar/sugo init` (or `npx @patricktabar/sugo init` / `sugo init` if linked locally) in the repository root.

2. Verify that:

- The `sugo.specs/` directory exists.
- Local skills are installed in `.agents/skills/`.
- The `<!-- sugo:start --> ... <!-- sugo:end -->` block is present in `AGENT.md` (or `AGENTS.md` / `CLAUDE.md`).

3. Report the created/updated files concisely to the user and remind them they can now describe any feature to start `sugo-grill`.
