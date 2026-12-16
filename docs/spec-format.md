# Formato .sugo.md, diagnostica e schema IR

## 1. Convenzioni File e Percorsi

- **Directory consumer:** sugo.specs/ nella root del repository.
- **Naming file:** `<kebab-case-feature>.sugo.md` (es. sugo.specs/chiusura-commessa.sugo.md).
- **Encoding:** UTF-8, fine riga LF (`\n`).

## 2. Struttura del Documento .sugo.md

### 2.1 Frontmatter YAML (Obbligatorio)

Deve aprire il file delimitato da marcatori standard:

- id: identificativo univoco della specifica (stringa non vuota, es. COMM-04, AUTH-01).
- title: titolo sintetico della feature (stringa non vuota).
- status: uno tra DRAFT, GRILLING, FROZEN.

### 2.2 Sezioni Strutturali (## SECTION)

Le 5 sezioni obbligatorie nell'ordine raccomandato:

- **## CONTEXT**
  - Obbligatorio: `- GOAL: <descrizione obiettivo>`
  - Obbligatorio: `- OUT_OF_SCOPE: <cosa è esplicitamente escluso>`
- **## ACTORS & STATES**
  - Obbligatorio: `- Actors: <Actor1>, <Actor2>, ...`
  - Opzionale (se stateless): `- States: <State1> -> <State2> -> ...`
- **## RULES**
  - Elenco puntato (`- ...`) di regole comportamentali formali.
  - Ciascuna regola inizia obbligatoriamente con `WHEN <evento/azione>`, può avere una condizione `IF <condizione>`, richiede `THEN <effetto>`, ed è facoltativamente integrabile con `ELSE <alternativa>` e `AND ALWAYS <effetto garantito>`.
- **## INVARIANTS**
  - Elenco puntato (`- ...`) di proprietà vincolanti e non negoziabili introdotte da prefissi formali `NEVER` o `ALWAYS`.
- **## EDGE_CASES**
  - Elenco puntato (`- ...`) di casi limite risolti (`WHEN ... IF ... THEN ...`) oppure punti aperti marcati con il tag `[TBD]`.

## Codici di diagnostica

| Codice | Identificativo | Descrizione / Condizione di Errore |
| --- | --- | --- |
| **E01** | MISSING_FRONTMATTER | Frontmatter YAML assente o sintatticamente malformato. |
| **E02** | INVALID_STATUS | Valore status assente o non conforme al dominio DRAFT \| GRILLING \| FROZEN. |
| **E03** | MISSING_SECTION | Mancanza di una o più sezioni minime obbligatorie (CONTEXT, ACTORS & STATES, RULES, INVARIANTS, EDGE_CASES). |
| **E04** | MISSING_CONTEXT_FIELDS | Mancanza dei campi formali GOAL: o OUT_OF_SCOPE: all'interno della sezione CONTEXT. |
| **E05** | MISSING_ACTORS | Mancanza della dichiarazione di lista Actors: nella sezione ACTORS & STATES. |
| **E06** | UNRESOLVED_TBD | Presenza di una o più occorrenze residue di token [TBD] all'interno del file (provoca exit code 1). |
| **E07** | NOT_FROZEN | Il valore del campo non è conforme (status !== "FROZEN"). Bloccante di default; ignorato se invocato con --allow-unfrozen. |

- E08 MALFORMED_RULE — Una regola di RULES o EDGE_CASES non inizia con WHEN oppure manca di THEN.
- E09 MALFORMED_INVARIANT — Un elemento di INVARIANTS non inizia con NEVER o ALWAYS.

Con il flag `--allow-unfrozen`, E06 ed E07 vengono declassati a warning (exit code 0); tutti gli altri codici restano errori.

## Schema JSON IR

Quando il file supera `sugo lint` in stato `FROZEN`, `sugo compile` serializza e produce su stdout la rappresentazione intermedia (JSON IR) deterministica:

```json
{
  "version": "0.1.0",
  "source": "sugo.specs/chiusura-commessa.sugo.md",
  "meta": {
    "id": "COMM-04",
    "title": "Chiusura Commessa",
    "status": "FROZEN"
  },
  "context": {
    "goal": "Permettere al Titolare di chiudere una commessa completata consolidando i dati.",
    "outOfScope": "Fatturazione fiscale e invio PEC."
  },
  "actors": ["Titolare", "Collaboratore"],
  "states": ["Draft", "InProgress", "InReview", "Completed"],
  "rules": [
    {
      "raw": "WHEN Collaboratore registra una voce IF state is Draft or InProgress THEN incrementa voci registrate AND ALWAYS salva autore e timestamp.",
      "when": "Collaboratore registra una voce",
      "if": "state is Draft or InProgress",
      "then": "incrementa voci registrate",
      "else": null,
      "always": "salva autore e timestamp."
    },
    {
      "raw": "WHEN Titolare chiude la commessa IF state is InProgress and client confirmed and entries > 0 THEN set state to Completed ELSE reject with missing requirement reason.",
      "when": "Titolare chiude la commessa",
      "if": "state is InProgress and client confirmed and entries > 0",
      "then": "set state to Completed",
      "else": "reject with missing requirement reason.",
      "always": null
    }
  ],
  "invariants": [
    {
      "type": "NEVER",
      "statement": "allow Collaboratore to change state."
    },
    {
      "type": "NEVER",
      "statement": "modify a Completed job."
    }
  ],
  "edgeCases": [
    {
      "raw": "WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.",
      "when": "Collaboratore registra una voce",
      "if": "state is InReview",
      "then": "reject as locked.",
      "else": null,
      "always": null
    },
    {
      "raw": "WHEN Titolare riapre una commessa IF state is Completed and closed less than 24h ago THEN set state to InReview.",
      "when": "Titolare riapre una commessa",
      "if": "state is Completed and closed less than 24h ago",
      "then": "set state to InReview.",
      "else": null,
      "always": null
    }
  ]
}
```
