# Installazione e Primo Avvio

## Prerequisiti

- **Bun** (>= 1.1) oppure **Node.js** (>= 20.0).
- Un agente di coding compatibile con AGENT.md / CLAUDE.md o Agentic Skills (Zed, Antigravity, Claude Code, Cursor, OMP, Hermes).

## Installazione

### Opzione A: Utilizzo diretto senza installazione (consigliata)

```bash
bunx @patricktabar/sugo init
# oppure con Node.js / pnpm
npx @patricktabar/sugo init
pnpm dlx @patricktabar/sugo init
```

### Opzione B: Installazione nel singolo progetto

```bash
bun add -d @patricktabar/sugo
# oppure
pnpm add -D @patricktabar/sugo
```

### Opzione C: Sviluppo locale da sorgente (bun link)

```bash
git clone https://github.com/patricktabar/sugo.git
cd sugo
bun install
bun run build
bun link
```

Da quel momento il comando sugo sarà disponibile globalmente in qualsiasi repository locale.

## Cosa fa sugo init nel tuo progetto

Eseguendo sugo init nella root di un repository:

- Crea la directory sugo.specs/ se non esiste.
- Copia le tre skill (sugo-init, sugo-grill, sugo-build) in .agents/skills/.
- Inserisce (o aggiorna senza toccare il resto del file) un blocco delimitato da `<!-- sugo:start -->` e `<!-- sugo:end -->` dentro AGENT.md (oppure AGENTS.md o CLAUDE.md se già presenti).
