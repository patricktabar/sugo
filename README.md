<p align="center">
  <img src="./assets/sugo-logo-en.jpg" alt="@patricktabar/sugo — Just the sauce, no fluff." width="720" />
</p>

# @patricktabar/sugo

**Solo il sugo, niente fuffa.** Un micro-framework di Spec-Driven Development per agenti AI: specifiche compatte in Controlled Natural Language (`.sugo.md`), interrogazione socratica obbligatoria (`sugo-grill`) e validazione deterministica (`sugo lint` / `sugo compile`).

## Perché Sugo?

Gli approcci esistenti allo Spec-Driven Development cadono spesso in due estremi:

- **Troppo prolissi** (GitHub Spec Kit, BMAD, Kiro): generano centinaia di righe su più file Markdown, spostando il collo di bottiglia dalla scrittura del codice alla revisione manuale di muri di testo.
- **Troppo formali** (Lean 4, TLA+, Quint): potentissimi, ma equivalenti a scrivere il software due volte in due linguaggi diversi.

**Sugo** sta esattamente nel mezzo:

- **Un solo file compatto (30–50 righe)** in `sugo.specs/<feature>.sugo.md`.
- **Poche keyword inglesi in MAIUSCOLO** (`GOAL`, `OUT_OF_SCOPE`, `WHEN`, `IF`, `THEN`, `ELSE`, `NEVER`, `ALWAYS`, `[TBD]`) leggibili in 10 secondi da umani e verificabili da un linter statico.
- **Grill-first obbligatorio:** l'agente non tocca `src/` finché non ha interrogato i requisiti ambigui e portato la spec da DRAFT / GRILLING a FROZEN.

## Installazione Rapida

Esecuzione diretta senza installazione globale:

```bash
bunx @patricktabar/sugo init
# oppure
npx @patricktabar/sugo init
```

Installazione come devDependency nel progetto:

```bash
bun add -d @patricktabar/sugo
# oppure
pnpm add -D @patricktabar/sugo
```

## Workflow in 3 Passi

Il ciclo di vita di una specifica segue le fasi: **🍅 GRILLING** ➔ **🥫 FROZEN** ➔ **🍝 BUILD**

### 1. Inizializza il repository (sugo init)

```bash
sugo init
```

Il comando è idempotente e prepara il progetto consumer:

- Crea la cartella `sugo.specs/`.
- Installa le 3 skill in `.agents/skills/` (`sugo-init`, `sugo-grill`, `sugo-build`).
- Inietta il blocco di governance delimitato (`<!-- sugo:start -->` ... `<!-- sugo:end -->`) in `AGENT.md` (o `AGENTS.md` / `CLAUDE.md`).

### 2. Interroga e congela la specifica (sugo-grill)

Scrivi in chat la tua idea grezza (o invoca `/sugo-grill`). L'agente:

- Crea o aggiorna `sugo.specs/<feature>.sugo.md` con stato iniziale 🍅 GRILLING.
- Stampa il file intero nella risposta in chat per verifica immediata.
- Segnala i punti ambigui con `[TBD]` e ti pone al massimo 3 domande mirate alla volta.
- Quando tutti i `[TBD]` sono risolti, imposta lo stato a 🥫 FROZEN e valida con `sugo lint`.

### 3. Compila e genera il codice (🍝 BUILD / sugo-build)

Verifica della specifica tramite linter:

```bash
$ sugo lint sugo.specs/chiusura-commessa.sugo.md
✔ [SPEC] chiusura-commessa.sugo.md
   status: 🥫 FROZEN
   tbd: 0 remaining
   invariants: 2 verified
✨ Ready for 🍝 BUILD
```

Compilazione e generazione codice:

```bash
sugo compile sugo.specs/chiusura-commessa.sugo.md
```

L'agente (o la skill `sugo-build`) verifica che la spec sia `FROZEN` e priva di `[TBD]`, estrae il JSON IR e implementa codice di produzione e test in `src/` rispettando strettamente `GOAL`, `OUT_OF_SCOPE`, `RULES`, `INVARIANTS` ed `EDGE_CASES`.

## Esempio di File `.sugo.md`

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

## Comandi CLI

| Comando | Descrizione |
| --- | --- |
| `sugo init [dir]` | Inizializza `sugo.specs/`, copia le skill e aggiorna `AGENT.md` in modo idempotente. |
| `sugo lint [path]` | Verifica sintassi, sezioni, assenza di `[TBD]` e stato `FROZEN`. Flag: `--allow-unfrozen`, `--json`. |
| `sugo compile <file>` | Valida il file ed estrae il JSON IR deterministico per la generazione di codice e test. |

## Documentazione

- [Installazione e primo avvio](docs/getting-started.md)
- [Guida pratica al flusso quotidiano](docs/workflow.md)
- [Guida alle keyword .sugo.md](docs/syntax-guide.md)
- [Formato .sugo.md, diagnostica e schema IR](docs/spec-format.md)
- [Integrazione con Git hooks e CI](docs/ci-and-hooks.md)
- [Domande frequenti](docs/faq.md)

## Sviluppo

```bash
git clone https://github.com/patricktabar/sugo.git
cd sugo
bun install
bun run check
bun run build
bun test
bun link
```

Le convenzioni del repository sono descritte in [AGENTS.md](AGENTS.md).

## Licenza

MIT © Patrick Tabarelli
