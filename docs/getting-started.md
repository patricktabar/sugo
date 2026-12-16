# Installation and First Run

## Prerequisites

- **Bun** (>= 1.1) or **Node.js** (>= 20.0).
- A coding agent compatible with AGENT.md / CLAUDE.md or Agentic Skills (Zed, Antigravity, Claude Code, Cursor, OMP, Hermes).

## Installation

### Option A: Direct use without installation (recommended)

```bash
bunx @patricktabar/sugo init
# or with Node.js / pnpm
npx @patricktabar/sugo init
pnpm dlx @patricktabar/sugo init
```

### Option B: Installation in a single project

```bash
bun add -d @patricktabar/sugo
# or
pnpm add -D @patricktabar/sugo
```

### Option C: Local development from source (bun link)

```bash
git clone https://github.com/patricktabar/sugo.git
cd sugo
bun install
bun run build
bun link
```

From then on the `sugo` command is globally available in any local repository.

## What `sugo init` does in your project

Running `sugo init` in a repository root:

- Creates the `sugo.specs/` directory if it does not exist.
- Copies the three skills (`sugo-init`, `sugo-grill`, `sugo-build`) into `.agents/skills/`.
- Inserts (or updates without touching the rest of the file) a block delimited by `<!-- sugo:start -->` and `<!-- sugo:end -->` inside `AGENT.md` (or `AGENTS.md` / `CLAUDE.md` if already present).
